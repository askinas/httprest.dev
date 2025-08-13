-- Migration: public.users table, RLS policies, and auth.users triggers
-- This migration is idempotent and safe to run multiple times.

begin;

-- Create profile table (1:1 with auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.users is 'Application user profile linked 1:1 with auth.users';
comment on column public.users.display_name is 'Display name sourced from user metadata';
comment on column public.users.avatar_url is 'Avatar URL sourced from user metadata';

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

-- Enable RLS and define policies
alter table public.users enable row level security;

-- Read own row
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
on public.users
for select
using (auth.uid() = id);

-- Update own row
drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
on public.users
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- Grants (privileges are still constrained by RLS)
grant usage on schema public to anon, authenticated, service_role;
grant select, update on public.users to authenticated;

-- Auto-create a public.users row when a new auth user registers
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, display_name, avatar_url)
  values (
    new.id,
    nullif(coalesce(new.raw_user_meta_data->>'displayName', new.raw_user_meta_data->>'full_name'), ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Keep profile fields in sync if raw_user_meta_data changes
create or replace function public.sync_profile_on_metadata_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
  set display_name = coalesce(
        nullif(new.raw_user_meta_data->>'displayName',''),
        nullif(new.raw_user_meta_data->>'full_name',''),
        display_name
      ),
      avatar_url = coalesce(
        new.raw_user_meta_data->>'avatar_url',
        new.raw_user_meta_data->>'picture',
        avatar_url
      ),
      updated_at = timezone('utc', now())
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
after update of raw_user_meta_data on auth.users
for each row execute function public.sync_profile_on_metadata_change();

commit;