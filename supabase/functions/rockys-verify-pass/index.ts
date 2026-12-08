import { json, preflight } from "../_shared/cors.ts";
import { sessionFrom, staffCred, verifySession } from "../_shared/staff-auth.ts";
import { adminClient } from "../_shared/supabase-admin.ts";

type PassRow = {
  id: string;
  token: string;
  pass_type: string;
  buyer_name: string | null;
  buyer_email: string | null;
  status: string;
  purchased_at: string;
  expires_at: string;
  used_at: string | null;
};

function judge(pass: PassRow | null, now = Date.now()): string {
  if (!pass) return "NOT_FOUND";
  if (pass.used_at) return "ALREADY_USED";
  if (pass.status === "refunded") return "REFUNDED";
  if (new Date(pass.expires_at).getTime() <= now) return "EXPIRED";
  return "VALID";
}

function publicPass(pass: PassRow) {
  return {
    id: pass.id,
    token: pass.token,
    pass_type: pass.pass_type,
    buyer_name: pass.buyer_name,
    purchased_at: pass.purchased_at,
    expires_at: pass.expires_at,
    used_at: pass.used_at,
    status: pass.status
  };
}

function staffPass(pass: PassRow) {
  return { ...publicPass(pass), buyer_email: pass.buyer_email };
}

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: { action?: string; token?: string; order_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const action = body.action || "";

  try {
    const admin = adminClient();
    if (action === "buyer" || action === "staff_status" || action === "redeem") {
      const token = String(body.token || "");
      if (!/^[a-f0-9]{32,}$/i.test(token)) return json({ result: "NOT_FOUND", pass: null });

      if (action !== "buyer") {
        const ok = await verifySession(sessionFrom(req), await staffCred());
        if (!ok) return json({ error: "Staff login required" }, 401);
      }

      const { data, error } = await admin
        .from("rockys_day_passes")
        .select("id, token, pass_type, buyer_name, buyer_email, status, purchased_at, expires_at, used_at")
        .eq("token", token)
        .maybeSingle();
      if (error) return json({ error: "Could not read the pass" }, 500);
      const pass = data as PassRow | null;
      const result = judge(pass);

      if (action === "redeem") {
        if (result !== "VALID" || !pass) return json({ result, pass: pass ? staffPass(pass) : null });
        const usedAt = new Date().toISOString();
        const { error: updateError } = await admin
          .from("rockys_day_passes")
          .update({ used_at: usedAt, status: "redeemed" })
          .eq("id", pass.id)
          .is("used_at", null);
        if (updateError) return json({ error: "Could not check in" }, 500);
        pass.used_at = usedAt;
        pass.status = "redeemed";
        return json({ result: "ALREADY_USED", pass: staffPass(pass) });
      }

      return json({
        result,
        pass: pass ? (action === "buyer" ? publicPass(pass) : staffPass(pass)) : null
      });
    }

    if (action === "lookup_order") {
      const orderId = String(body.order_id || "");
      if (!orderId || orderId.length > 80) return json({ result: "NOT_FOUND", pass: null });
      const { data, error } = await admin
        .from("rockys_day_passes")
        .select("id, token, pass_type, buyer_name, buyer_email, status, purchased_at, expires_at, used_at")
        .eq("square_order_id", orderId)
        .maybeSingle();
      if (error) return json({ error: "Could not read the pass" }, 500);
      const pass = data as PassRow | null;
      return json({ result: judge(pass), pass: pass ? publicPass(pass) : null });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("rockys-verify-pass", err instanceof Error ? err.message : "failed");
    return json({ error: "Pass check failed" }, 500);
  }
});
