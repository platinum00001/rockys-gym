import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

export function serviceRoleKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const single = Deno.env.get("SUPABASE_SECRET_KEY");
  if (single) return single;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!raw) throw new Error("Service role key is not configured");
  const parsed = JSON.parse(raw) as Record<string, string>;
  const key = parsed.default || parsed.service_role;
  if (!key) throw new Error("Service role key is not configured");
  return key;
}

export function adminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) throw new Error("SUPABASE_URL is not configured");
  return createClient(url, serviceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
