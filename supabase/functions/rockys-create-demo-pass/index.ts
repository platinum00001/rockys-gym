import { json, preflight } from "../_shared/cors.ts";
import { computeExpiry } from "../_shared/expiry.ts";
import { adminClient } from "../_shared/supabase-admin.ts";
import { setting } from "../_shared/staff-auth.ts";

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if ((await setting("demo_mode", "ROCKYS_DEMO_MODE")) !== "true") {
    return json({ error: "Demo passes are turned off" }, 403);
  }

  let body: { buyer_name?: string; buyer_email?: string; pass_type?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const name = String(body.buyer_name || "").trim();
  const email = String(body.buyer_email || "").trim();
  const passType = body.pass_type === "week" ? "week" : "day";
  if (name.length < 1 || name.length > 120) return json({ error: "Name is required" }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Email is required" }, 400);

  const purchased = new Date();
  const row: Record<string, unknown> = {
    token: randomToken(),
    pass_type: passType,
    buyer_name: name,
    buyer_email: email,
    status: "paid",
    purchased_at: purchased.toISOString(),
    expires_at: computeExpiry(purchased, passType).toISOString()
  };

  try {
    const admin = adminClient();
    const header = req.headers.get("Authorization") || "";
    const jwt = header.replace(/^Bearer\s+/i, "");
    if (jwt.split(".").length === 3) {
      const { data: userData } = await admin.auth.getUser(jwt);
      if (userData.user) row.user_id = userData.user.id;
    }
    const { data, error } = await admin
      .from("rockys_day_passes")
      .insert(row)
      .select("id, token, pass_type, buyer_name, purchased_at, expires_at, used_at, status")
      .single();
    if (error) return json({ error: "Could not create the demo pass" }, 500);
    return json(data);
  } catch (err) {
    console.error("rockys-create-demo-pass", err instanceof Error ? err.message : "failed");
    return json({ error: "Could not create the demo pass" }, 500);
  }
});
