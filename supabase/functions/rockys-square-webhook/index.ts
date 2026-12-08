import { json } from "../_shared/cors.ts";
import { computeExpiry } from "../_shared/expiry.ts";
import { verifySquareSignature } from "../_shared/square.ts";
import { adminClient } from "../_shared/supabase-admin.ts";

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function paymentFrom(body: Record<string, unknown>): Record<string, unknown> | null {
  const data = body.data as Record<string, unknown> | undefined;
  const object = data?.object as Record<string, unknown> | undefined;
  if (!object) return null;
  if (object.payment && typeof object.payment === "object") return object.payment as Record<string, unknown>;
  if (typeof object.status === "string" || object.amount_money) return object;
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const raw = await req.text();
  const signature = req.headers.get("x-square-hmacsha256-signature") || "";
  const key = Deno.env.get("ROCKYS_SQUARE_WEBHOOK_SIGNATURE_KEY") || "";
  const notificationUrl = Deno.env.get("ROCKYS_SQUARE_WEBHOOK_NOTIFICATION_URL") || "";
  const valid = await verifySquareSignature(raw, signature, key, notificationUrl);
  if (!valid) return json({ error: "Invalid signature" }, 403);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const type = String(body.type || "");
  if (type !== "payment.updated" && type !== "payment.created") {
    return json({ ignored: true });
  }
  const payment = paymentFrom(body);
  if (!payment) return json({ ignored: true });
  if (payment.status !== "COMPLETED") return json({ ignored: true, status: payment.status });

  const amount = payment.amount_money as { amount?: number; currency?: string } | undefined;
  const cents = Number(amount?.amount);
  if (amount?.currency && amount.currency !== "USD") return json({ ignored: true, reason: "currency" });

  const dayCents = Number(Deno.env.get("ROCKYS_DAY_PASS_CENTS") || "1500");
  const weekCents = Number(Deno.env.get("ROCKYS_WEEK_PASS_CENTS") || "3000");
  const note = String(payment.note || "").toLowerCase();
  let passType: "day" | "week" | null = null;
  if (note.includes("week")) passType = "week";
  else if (note.includes("day")) passType = "day";
  else if (cents === weekCents) passType = "week";
  else if (cents === dayCents) passType = "day";
  if (!passType) return json({ ignored: true, reason: "not a pass amount" });

  const squarePaymentId = String(payment.id || "");
  if (!squarePaymentId) return json({ error: "Missing payment id" }, 400);
  const purchased = payment.created_at ? new Date(String(payment.created_at)) : new Date();
  const when = Number.isNaN(purchased.getTime()) ? new Date() : purchased;
  const row = {
    token: randomToken(),
    pass_type: passType,
    buyer_name: null,
    buyer_email: payment.buyer_email_address ? String(payment.buyer_email_address) : null,
    square_order_id: payment.order_id ? String(payment.order_id) : null,
    square_payment_id: squarePaymentId,
    amount_cents: Number.isFinite(cents) ? cents : null,
    status: "paid",
    purchased_at: when.toISOString(),
    expires_at: computeExpiry(when, passType).toISOString(),
    user_id: null as string | null
  };

  try {
    const admin = adminClient();
    const { data: existing } = await admin
      .from("rockys_day_passes")
      .select("id")
      .eq("square_payment_id", squarePaymentId)
      .maybeSingle();
    if (existing) return json({ ok: true, duplicate: true });
    if (row.buyer_email) {
      const { data: member } = await admin
        .from("rockys_members")
        .select("id")
        .eq("email", String(row.buyer_email).toLowerCase())
        .maybeSingle();
      if (member?.id) row.user_id = member.id;
    }
    const { error } = await admin.from("rockys_day_passes").insert(row);
    if (error) {
      console.error("rockys-square-webhook insert", error.code);
      return json({ error: "Could not store the pass" }, 500);
    }
    return json({ ok: true });
  } catch (err) {
    console.error("rockys-square-webhook", err instanceof Error ? err.message : "failed");
    return json({ error: "Could not store the pass" }, 500);
  }
});
