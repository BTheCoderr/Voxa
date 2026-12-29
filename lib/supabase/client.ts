import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/db/database.types';
import { env } from '@/lib/env';
import { createSupabaseAuthStorage } from '@/lib/supabase/authStorage';

/**
 * createClient throws if URL/key are empty. Use inert placeholders for local UI runs without `.env`.
 * All real auth/DB calls should still guard on `env.supabaseConfigured` (or handle errors).
 */
const supabaseUrl = env.supabaseUrl || 'https://offline.voxa.local';
const supabaseAnonKey =
  env.supabaseAnonKey ||
  'REMOVED_SECRET';

const authStorage = createSupabaseAuthStorage();

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    /** Native: we handle `voxa://` in `app/auth/callback`. Avoid auto-parsing random URLs. */
    detectSessionInUrl: false,
    /** Hash/token deep links for `voxa://auth/callback`; keep explicit (also default in supabase-js). */
    flowType: 'implicit',
  },
});
