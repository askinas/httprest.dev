import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from './config.js';

export const supabasePublic: SupabaseClient = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_ANON_KEY
);

export const supabaseAdmin: SupabaseClient = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

export async function getOAuthUrl(opts: {
  provider: 'google';
  redirectTo: string;
  state?: string;
  codeChallenge?: string;
}) {
  const { provider, redirectTo, state, codeChallenge } = opts;
  const { data, error } = await supabasePublic.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        ...(state ? { state } : {}),
        ...(codeChallenge
          ? { code_challenge: codeChallenge, code_challenge_method: 'S256' }
          : {})
      }
    }
  });
  if (error) throw error;
  if (!data || !data.url) throw new Error('Failed to obtain OAuth URL');
  return data.url;
}

export type TokenExchangeResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, any>;
    [k: string]: any;
  };
};

export async function exchangeAuthCodeForSession(params: {
  code: string;
  redirectUri: string;
  codeVerifier?: string;
}): Promise<TokenExchangeResponse> {
  const { code, redirectUri, codeVerifier } = params;
  const url = new URL(`${config.SUPABASE_URL}/auth/v1/token`);
  url.searchParams.set('grant_type', 'authorization_code');

  const resp = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      apikey: config.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${config.SUPABASE_ANON_KEY}`
    },
    body: JSON.stringify({
      code,
      redirect_uri: redirectUri,
      ...(codeVerifier ? { code_verifier: codeVerifier } : {})
    })
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Token exchange failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  return (await resp.json()) as TokenExchangeResponse;
}