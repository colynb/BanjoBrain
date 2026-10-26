import { deleteAccount, type DeletionActions } from './deletion.ts';
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store',
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
export function deletionHandler(verify: (request: Request) => Promise<string>, actions: DeletionActions) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response(null, { headers });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    let userId: string;
    try { userId = await verify(request); }
    catch { return json({ error: 'Sign in again before requesting deletion.' }, 401); }
    try {
      const body = await request.json();
      if (body.confirm !== true || Object.keys(body).some(key => !['confirm', 'expectedUserId'].includes(key))) return json({ error: 'Explicit confirmation required.' }, 400);
      // Identity comes only from verification. Expected ID is a race guard,
      // never an authority to select an account for deletion.
      if (body.expectedUserId !== userId) return json({ error: 'Account changed. Confirm deletion again.' }, 409);
    } catch { return json({ error: 'Invalid confirmation' }, 400); }
    try { await actions.enqueue(userId); }
    catch { return json({ error: 'Could not register deletion. Please retry.' }, 503); }
    try { await deleteAccount(userId, actions); return json({ status: 'deleted' }); }
    catch { return json({ status: 'pending', message: 'Deletion registered. Cleanup will retry automatically.' }, 202); }
  };
}
