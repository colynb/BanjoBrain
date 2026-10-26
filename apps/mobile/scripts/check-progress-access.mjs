// Read-only HTTP boundary check. Run with Node's --env-file flag; never log keys.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Supabase public configuration is missing');
const endpoint = new URL('/rest/v1/completed_sessions?select=id&limit=1', url);
const forgedToken = [
  { alg: 'RS256', typ: 'JWT', kid: 'deliberately-invalid' },
  { sub: 'user_boundary_test', role: 'authenticated', iss: 'https://singular-tick-4907.clerk.accounts.dev', exp: Math.floor(Date.now() / 1000) + 60 },
].map(value => Buffer.from(JSON.stringify(value)).toString('base64url')).join('.') + '.invalid';
for (const [name, token] of [['anonymous request', null], ['forged token', forgedToken]]) {
  const response = await fetch(endpoint, {
    headers: { apikey: key, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    signal: AbortSignal.timeout(15000),
  });
  if (![401, 403].includes(response.status)) {
    throw new Error(`${name}: expected access denial, received HTTP ${response.status}`);
  }
  console.log(`PASS: ${name} denied (HTTP ${response.status})`);
}
