import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

// Clerk owns authentication. Supabase receives a fresh Clerk token per request.
// Never persist a second Supabase Auth session alongside Clerk.
export function createProgressClient(getToken: () => Promise<string | null>) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    accessToken: getToken,
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
