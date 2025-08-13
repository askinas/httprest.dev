import { z } from 'zod';

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_JWT_SECRET: z.string().min(1),
  API_PORT: z.string().optional().default('4000'),
  API_PUBLIC_URL: z.string().url(),
  FRONTEND_PUBLIC_URL: z.string().url(),
  COOKIE_DOMAIN: z.string().optional().transform(v => (v && v.trim().length > 0 ? v : undefined)),
  NODE_ENV: z.enum(['development', 'production']).default('development')
});

const raw = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_JWT_SECRET: process.env.SUPABASE_JWT_SECRET,
  API_PORT: process.env.API_PORT,
  API_PUBLIC_URL: process.env.API_PUBLIC_URL,
  FRONTEND_PUBLIC_URL: process.env.FRONTEND_PUBLIC_URL,
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN,
  NODE_ENV: process.env.NODE_ENV
};

const parsed = envSchema.safeParse(raw);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Configuration validation failed');
}

export const config = {
  SUPABASE_URL: parsed.data.SUPABASE_URL,
  SUPABASE_ANON_KEY: parsed.data.SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_JWT_SECRET: parsed.data.SUPABASE_JWT_SECRET,
  API_PORT: parseInt(parsed.data.API_PORT || '4000', 10),
  API_PUBLIC_URL: parsed.data.API_PUBLIC_URL,
  FRONTEND_PUBLIC_URL: parsed.data.FRONTEND_PUBLIC_URL,
  COOKIE_DOMAIN: parsed.data.COOKIE_DOMAIN,
  NODE_ENV: parsed.data.NODE_ENV
} as const;

export const isProd = config.NODE_ENV === 'production';

export type AppConfig = typeof config;