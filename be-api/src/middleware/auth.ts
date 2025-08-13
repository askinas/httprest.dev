import type { Request } from 'express';

export function getTokenFromRequest(req: Request): string | null {
  const auth = req.headers['authorization'];
  if (auth && typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.substring('Bearer '.length).trim() || null;
  }
  const c = (req as any).cookies || {};
  return (
    c['sb-access-token'] ||
    c['access-token'] ||
    null
  );
}