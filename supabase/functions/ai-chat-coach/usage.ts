import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

import type { Usage } from "./limits.ts";

export function envInt(name: string, fallback: number): number {
  const raw = Deno.env.get(name)?.trim();
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function utcToday(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getBearerToken(req: Request): string | null {
  const auth = req.headers.get("Authorization")?.trim();
  if (!auth?.toLowerCase().startsWith("bearer ")) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

export async function resolveUser(req: Request): Promise<{ id: string } | null> {
  const token = getBearerToken(req);
  if (!token) return null;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")?.trim();
  if (!supabaseUrl || !anonKey) return null;

  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id };
}

export function getServiceAdmin(): SupabaseClient | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** What one row of the usage table holds. `usageDate` is a UTC day, or FREE_USAGE_DATE. */
export async function getUsage(userId: string, usageDate: string): Promise<Usage | null> {
  const admin = getServiceAdmin();
  if (!admin) return null;

  const { data: row, error } = await admin
    .from("ai_coach_usage")
    .select("message_count, session_count")
    .eq("user_id", userId)
    .eq("usage_date", usageDate)
    .maybeSingle();

  if (error) {
    console.error(JSON.stringify({ event: "ai_coach_quota_select_error", code: error.code ?? null }));
    return null;
  }
  return { messages: row?.message_count ?? 0, sessions: row?.session_count ?? 0 };
}

async function increment(rpc: string, userId: string, usageDate: string): Promise<void> {
  const admin = getServiceAdmin();
  if (!admin) return;
  // Atomic (migration 20261126114022), so parallel requests can't overwrite each other's count.
  const { error } = await admin.rpc(rpc, { p_user_id: userId, p_usage_date: usageDate });
  if (error) console.error(JSON.stringify({ event: "ai_coach_quota_rpc_error", rpc, code: error.code ?? null }));
}

export function incrementMessages(userId: string, usageDate: string): Promise<void> {
  return increment("increment_ai_coach_usage", userId, usageDate);
}

export function incrementSessions(userId: string, usageDate: string): Promise<void> {
  return increment("increment_ai_coach_session", userId, usageDate);
}

export function countUserMessages(messages: { role: string }[]): number {
  return messages.filter((m) => m.role === "user").length;
}

export function isNewSessionStart(messages: { role: string }[]): boolean {
  return countUserMessages(messages) === 1;
}
