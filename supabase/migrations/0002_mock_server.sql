BEGIN;

-- 1) Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2) Workspaces and memberships
CREATE TABLE IF NOT EXISTS public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_memberships (
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','editor','viewer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_workspace_memberships_user ON public.workspace_memberships(user_id);

-- 3) Collections and requests
CREATE TABLE IF NOT EXISTS public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NULL,
  version text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_collections_workspace ON public.collections(workspace_id);

CREATE TABLE IF NOT EXISTS public.requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  method text NOT NULL,
  path text NOT NULL,
  headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  body jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_requests_collection ON public.requests(collection_id);

-- 4) Environments
CREATE TABLE IF NOT EXISTS public.environments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_environments_workspace ON public.environments(workspace_id);

CREATE TABLE IF NOT EXISTS public.environment_variables (
  environment_id uuid NOT NULL REFERENCES public.environments(id) ON DELETE CASCADE,
  key text NOT NULL,
  value text NOT NULL,
  secret boolean NOT NULL DEFAULT false,
  PRIMARY KEY (environment_id, key)
);

-- 5) Mocks and runtime entities
CREATE TABLE IF NOT EXISTS public.mocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  collection_id uuid NULL REFERENCES public.collections(id) ON DELETE SET NULL,
  collection_version_tag text NULL,
  environment_id uuid NULL REFERENCES public.environments(id) ON DELETE SET NULL,
  name text NOT NULL,
  base_url text NOT NULL,
  visibility text NOT NULL CHECK (visibility IN ('public','private')) DEFAULT 'public',
  runtime_latency_mode text NOT NULL CHECK (runtime_latency_mode IN ('none','fixed','range')) DEFAULT 'none',
  fixed_ms integer NULL,
  min_ms integer NULL,
  max_ms integer NULL,
  default_example_strategy text NOT NULL CHECK (default_example_strategy IN ('first','named','statusPreferred')) DEFAULT 'first',
  default_example_name text NULL,
  status_preferred integer NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, name)
);
CREATE INDEX IF NOT EXISTS idx_mocks_workspace ON public.mocks(workspace_id);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mock_id uuid NOT NULL REFERENCES public.mocks(id) ON DELETE CASCADE,
  prefix text NOT NULL,
  hashed_key text NOT NULL,
  scopes text[] NOT NULL DEFAULT ARRAY['runtime:read']::text[],
  last_used_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (mock_id, prefix)
);
CREATE INDEX IF NOT EXISTS idx_api_keys_mock_prefix ON public.api_keys(mock_id, prefix);

CREATE TABLE IF NOT EXISTS public.routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mock_id uuid NOT NULL REFERENCES public.mocks(id) ON DELETE CASCADE,
  method text NOT NULL,
  path_pattern text NOT NULL,
  priority integer NOT NULL DEFAULT 0,
  required_headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  body_match jsonb NULL,
  default_example_id uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_routes_mock ON public.routes(mock_id);
CREATE INDEX IF NOT EXISTS idx_routes_mock_method ON public.routes(mock_id, method);
CREATE INDEX IF NOT EXISTS idx_routes_mock_pri ON public.routes(mock_id, priority DESC);

CREATE TABLE IF NOT EXISTS public.examples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  name text NOT NULL,
  status integer NOT NULL DEFAULT 200,
  headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_examples_route ON public.examples(route_id);

CREATE TABLE IF NOT EXISTS public.logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mock_id uuid NOT NULL REFERENCES public.mocks(id) ON DELETE CASCADE,
  ts timestamptz NOT NULL DEFAULT now(),
  method text NOT NULL,
  path text NOT NULL,
  status integer NOT NULL,
  example_id uuid NULL REFERENCES public.examples(id) ON DELETE SET NULL,
  latency_ms integer NOT NULL,
  route_id uuid NULL REFERENCES public.routes(id) ON DELETE SET NULL,
  error text NULL,
  req_headers jsonb NULL,
  req_query jsonb NULL,
  req_body text NULL
);
CREATE INDEX IF NOT EXISTS idx_logs_mock_ts ON public.logs(mock_id, ts DESC);

-- 6) RLS: enable and policies

-- Enable RLS
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environment_variables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

-- Workspaces
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='workspaces' AND policyname='workspaces_select_members') THEN
    CREATE POLICY workspaces_select_members ON public.workspaces
      FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = workspaces.id AND m.user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='workspaces' AND policyname='workspaces_modify_admins') THEN
    CREATE POLICY workspaces_modify_admins ON public.workspaces
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = workspaces.id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = workspaces.id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Workspace memberships: members can view; owners/admins manage
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='workspace_memberships' AND policyname='memberships_select_members') THEN
    CREATE POLICY memberships_select_members ON public.workspace_memberships
      FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = workspace_memberships.workspace_id AND m.user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='workspace_memberships' AND policyname='memberships_modify_admins') THEN
    CREATE POLICY memberships_modify_admins ON public.workspace_memberships
      FOR ALL USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = workspace_memberships.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin'))
      ) WITH CHECK (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = workspace_memberships.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin'))
      );
  END IF;
END$$;

-- Collections
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_select_members') THEN
    CREATE POLICY collections_select_members ON public.collections
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = collections.workspace_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_write_editors') THEN
    CREATE POLICY collections_write_editors ON public.collections
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = collections.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY collections_update_editors ON public.collections
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = collections.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = collections.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY collections_delete_admins ON public.collections
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.workspace_memberships m
          WHERE m.workspace_id = collections.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Requests (tie via collections)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='requests' AND policyname='requests_select_members') THEN
    CREATE POLICY requests_select_members ON public.requests
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.collections c
          JOIN public.workspace_memberships m ON m.workspace_id = c.workspace_id
          WHERE c.id = requests.collection_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='requests' AND policyname='requests_write_editors') THEN
    CREATE POLICY requests_write_editors ON public.requests
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.collections c
          JOIN public.workspace_memberships m ON m.workspace_id = c.workspace_id
          WHERE c.id = requests.collection_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY requests_update_editors ON public.requests
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.collections c
          JOIN public.workspace_memberships m ON m.workspace_id = c.workspace_id
          WHERE c.id = requests.collection_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.collections c
          JOIN public.workspace_memberships m ON m.workspace_id = c.workspace_id
          WHERE c.id = requests.collection_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY requests_delete_admins ON public.requests
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.collections c
          JOIN public.workspace_memberships m ON m.workspace_id = c.workspace_id
          WHERE c.id = requests.collection_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Environments and variables
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='environments' AND policyname='env_select_members') THEN
    CREATE POLICY env_select_members ON public.environments
      FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = environments.workspace_id AND m.user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='environments' AND policyname='env_write_editors') THEN
    CREATE POLICY env_write_editors ON public.environments
      FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = environments.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      );
    CREATE POLICY env_update_editors ON public.environments
      FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = environments.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      ) WITH CHECK (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = environments.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      );
    CREATE POLICY env_delete_admins ON public.environments
      FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = environments.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin'))
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='environment_variables' AND policyname='envvars_select_members') THEN
    CREATE POLICY envvars_select_members ON public.environment_variables
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.environments e
          JOIN public.workspace_memberships m ON m.workspace_id = e.workspace_id
          WHERE e.id = environment_variables.environment_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='environment_variables' AND policyname='envvars_write_editors') THEN
    CREATE POLICY envvars_write_editors ON public.environment_variables
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.environments e
          JOIN public.workspace_memberships m ON m.workspace_id = e.workspace_id
          WHERE e.id = environment_variables.environment_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY envvars_update_editors ON public.environment_variables
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.environments e
          JOIN public.workspace_memberships m ON m.workspace_id = e.workspace_id
          WHERE e.id = environment_variables.environment_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.environments e
          JOIN public.workspace_memberships m ON m.workspace_id = e.workspace_id
          WHERE e.id = environment_variables.environment_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY envvars_delete_admins ON public.environment_variables
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.environments e
          JOIN public.workspace_memberships m ON m.workspace_id = e.workspace_id
          WHERE e.id = environment_variables.environment_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Mocks
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='mocks' AND policyname='mocks_select_members') THEN
    CREATE POLICY mocks_select_members ON public.mocks
      FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = mocks.workspace_id AND m.user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='mocks' AND policyname='mocks_write_editors') THEN
    CREATE POLICY mocks_write_editors ON public.mocks
      FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = mocks.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      );
    CREATE POLICY mocks_update_editors ON public.mocks
      FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = mocks.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      ) WITH CHECK (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = mocks.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor'))
      );
    CREATE POLICY mocks_delete_admins ON public.mocks
      FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.workspace_memberships m WHERE m.workspace_id = mocks.workspace_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin'))
      );
  END IF;
END$$;

-- API Keys (via mocks)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='api_keys' AND policyname='apikeys_select_members') THEN
    CREATE POLICY apikeys_select_members ON public.api_keys
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = api_keys.mock_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='api_keys' AND policyname='apikeys_write_admins') THEN
    CREATE POLICY apikeys_write_admins ON public.api_keys
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = api_keys.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
    CREATE POLICY apikeys_delete_admins ON public.api_keys
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = api_keys.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Routes (via mocks)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='routes' AND policyname='routes_select_members') THEN
    CREATE POLICY routes_select_members ON public.routes
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = routes.mock_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='routes' AND policyname='routes_write_editors') THEN
    CREATE POLICY routes_write_editors ON public.routes
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = routes.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY routes_update_editors ON public.routes
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = routes.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = routes.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY routes_delete_admins ON public.routes
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = routes.mock_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Examples (via routes->mocks)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='examples' AND policyname='examples_select_members') THEN
    CREATE POLICY examples_select_members ON public.examples
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.routes r
          JOIN public.mocks mk ON mk.id = r.mock_id
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE r.id = examples.route_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='examples' AND policyname='examples_write_editors') THEN
    CREATE POLICY examples_write_editors ON public.examples
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.routes r
          JOIN public.mocks mk ON mk.id = r.mock_id
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE r.id = examples.route_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY examples_update_editors ON public.examples
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.routes r
          JOIN public.mocks mk ON mk.id = r.mock_id
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE r.id = examples.route_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.routes r
          JOIN public.mocks mk ON mk.id = r.mock_id
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE r.id = examples.route_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','editor')
        )
      );
    CREATE POLICY examples_delete_admins ON public.examples
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.routes r
          JOIN public.mocks mk ON mk.id = r.mock_id
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE r.id = examples.route_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
        )
      );
  END IF;
END$$;

-- Logs (via mocks)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='logs' AND policyname='logs_select_members') THEN
    CREATE POLICY logs_select_members ON public.logs
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.mocks mk
          JOIN public.workspace_memberships m ON m.workspace_id = mk.workspace_id
          WHERE mk.id = logs.mock_id AND m.user_id = auth.uid()
        )
      );
  END IF;
  -- Inserts by service role; no INSERT policy required for anon.
END$$;

COMMIT;

-- End migration