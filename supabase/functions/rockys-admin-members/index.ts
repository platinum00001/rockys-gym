import { json, preflight } from "../_shared/cors.ts";
import { sessionFrom, staffCred, verifySession } from "../_shared/staff-auth.ts";
import { adminClient } from "../_shared/supabase-admin.ts";

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (body.action !== "list") return json({ error: "Unknown action" }, 400);

  try {
    const cred = await staffCred();
    const ok = await verifySession(sessionFrom(req), cred);
    if (!ok) return json({ error: "Staff login required" }, 401);
    const admin = adminClient();
    const { data, error } = await admin
      .from("rockys_members")
      .select("name, email, phone, goals, heard_about, marketing_opt_in, created_at, last_login")
      .order("created_at", { ascending: false });
    if (error) return json({ error: "Could not load members" }, 500);
    return json({ members: data || [] });
  } catch (err) {
    console.error("rockys-admin-members", err instanceof Error ? err.message : "failed");
    return json({ error: "Could not load members" }, 500);
  }
});
