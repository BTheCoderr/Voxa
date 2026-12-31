import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { setAiConsent } from '@/lib/ai/consent';
import { restoreSession } from '@/lib/auth/restoreSession';
import { env } from '@/lib/env';
import { setLanguageTester } from '@/lib/i18n/setup';
import { isLanguageTester } from '@/lib/languages/testers';
import { syncLessons } from '@/lib/lessons/sync';
import { clearRecent } from '@/lib/practice/recentStorage';
import { setEventDay } from '@/lib/reminders/reminders';
import { clearUnfinished } from '@/lib/practice/unfinishedStorage';
import { logInRevenueCat, logOutRevenueCat } from '@/lib/purchases/revenuecat';
import { supabase } from '@/lib/supabase/client';

type AuthContextValue = {
  initialized: boolean;
  /** A saved login is waiting for a connection. `user` is null until it is confirmed. */
  reconnecting: boolean;
  session: Session | null;
  user: User | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [initialized, setInitialized] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    if (!env.supabaseConfigured) {
      setSession(null);
      setInitialized(true);
      return;
    }

    const cancelRestore = restoreSession(
      () => supabase.auth.getSession(),
      (restored) => {
        if (restored.session) setSession(restored.session);
        setReconnecting(restored.reconnecting);
        setInitialized(true);
      },
    );

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) setReconnecting(false);
    });

    return () => {
      cancelRestore();
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!initialized || !env.supabaseConfigured) return;
    const id = session?.user?.id;
    if (id) {
      void logInRevenueCat(id);
      void syncLessons(supabase, id).catch((e) => console.warn('syncLessons', e));
    } else if (!reconnecting) {
      void logOutRevenueCat();
    }
  }, [initialized, reconnecting, session?.user?.id]);

  const signedInUser = session?.user;
  useEffect(() => {
    if (signedInUser) void setLanguageTester(isLanguageTester(signedInUser));
  }, [signedInUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      initialized,
      reconnecting: reconnecting && !session,
      session,
      user: session?.user ?? null,
      signOut: async () => {
        if (env.supabaseConfigured) {
          await logOutRevenueCat();
          await supabase.auth.signOut();
          // The next person to sign in on this device answers for themselves.
          await setAiConsent(false);
          await clearUnfinished();
          await clearRecent();
          await setEventDay(null);
          await setLanguageTester(false);
        }
      },
    }),
    [initialized, reconnecting, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
