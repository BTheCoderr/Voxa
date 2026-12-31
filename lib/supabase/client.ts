import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/db/database.types';
import { env } from '@/lib/env';
import { createSupabaseAuthStorage } from '@/lib/supabase/authStorage';
import { perf } from '@/lib/perf/perf';

/**
 * createClient throws if URL/key are empty. Use inert placeholders for local UI runs without `.env`.
 * All real auth/DB calls should still guard on `env.supabaseConfigured` (or handle errors).
 */
const supabaseUrl = env.supabaseUrl || 'https://offline.voxa.local';
const supabaseAnonKey =
  env.supabaseAnonKey ||
  'REMOVED_SECRET';

/** Notes that the account service couldn't be reached. Never which address, person or row it was about. */
const watchedFetch: typeof fetch = async (input, init) => {
  try {
    const response = await fetch(input, init);
    if (response.status >= 500) perf.count('network_failure', { service: 'account', reason: `http_${response.status}` });
    return response;
  } catch (e) {
    if (!init?.signal?.aborted) perf.count('network_failure', { service: 'account', reason: 'network' });
    throw e;
  }
};

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: { fetch: watchedFetch },
  auth: {
    storage: createSupabaseAuthStorage(),
    autoRefreshToken: true,
    persistSession: true,
    /** Native: we handle `voxa://` in `app/auth/callback`. Avoid auto-parsing random URLs. */
    detectSessionInUrl: false,
    /** Hash/token deep links for `voxa://auth/callback`; keep explicit (also default in supabase-js). */
    flowType: 'implicit',
  },
});
