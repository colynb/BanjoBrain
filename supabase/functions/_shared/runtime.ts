import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.1.3';
import type { DeletionActions } from './deletion.ts';

export const issuer = Deno.env.get('CLERK_ISSUER') ?? '';
if (!issuer.startsWith('https://')) throw new Error('CLERK_ISSUER is required');
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
const clerkKey = Deno.env.get('CLERK_SECRET_KEY');
if (!clerkKey) throw new Error('Clerk backend secret is required');
export const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
export const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
export function json(body: unknown, status = 200) { return Response.json(body, { status, headers }); }
async function clerk(path: string, method = 'GET') {
  return await fetch(`https://api.clerk.com/v1${path}`, {
    method, headers: { Authorization: `Bearer ${clerkKey}` }, signal: AbortSignal.timeout(10000),
  });
}
export async function authenticatedUser(request: Request) {
  const match = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '');
  if (!match) throw new Error('Unauthorized');
  const { payload } = await jwtVerify(match[1], jwks, { issuer, algorithms: ['RS256'], requiredClaims: ['exp', 'iat', 'sub', 'sid'] });
  if (typeof payload.sub !== 'string' || !/^user_[A-Za-z0-9]+$/.test(payload.sub) || typeof payload.sid !== 'string' || !/^sess_[A-Za-z0-9]+$/.test(payload.sid)) throw new Error('Unauthorized');
  // Check live Clerk status, not just a possibly revoked but unexpired JWT.
  const response = await clerk(`/sessions/${encodeURIComponent(payload.sid)}`);
  if (!response.ok) throw new Error('Unauthorized');
  const session = await response.json();
  if (session.status !== 'active' || session.user_id !== payload.sub) throw new Error('Unauthorized');
  return payload.sub;
}
export const actions: DeletionActions = {
  async enqueue(userId) {
    const { error } = await db.rpc('request_account_deletion', { target_user: userId });
    if (error) throw error;
  },
  async purgeProgress(userId) {
    const { error } = await db.from('completed_sessions').delete().eq('user_id', userId);
    if (error) throw error;
  },
  async deleteIdentity(userId) {
    const response = await clerk(`/users/${encodeURIComponent(userId)}`, 'DELETE');
    if (!response.ok && response.status !== 404) throw new Error('Clerk deletion failed');
  },
  async finish(userId) {
    const { error } = await db.from('account_deletion_requests').update({ completed_at: new Date().toISOString() }).eq('user_id', userId);
    if (error) throw error;
  },
};
