import { json, preflight } from "../_shared/cors.ts";
import { issueSession, passwordMatches, sessionFrom, staffPassword, verifySession } from "../_shared/staff-auth.ts";
import { adminClient } from "../_shared/supabase-admin.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim().slice(0, 80) || "unknown";
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

function cleanUrl(value: unknown): string | null {
  const raw = cleanText(value, 500);
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Link must be a full http or https URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Link must be http or https");
  }
  return url.toString();
}

function parseTime(value: unknown): string | null {
  if (value == null || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error("That date is not valid");
  return date.toISOString();
}

function statusFor(starts: string | null, ends: string | null): "upcoming" | "past" {
  const end = ends || starts;
  if (!end) return "upcoming";
  return new Date(end).getTime() < Date.now() ? "past" : "upcoming";
}

function sniff(bytes: Uint8Array, claimed: string): string | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  if (claimed === "image/jpg") return null;
  return null;
}

function decodeImage(data: string): Uint8Array {
  const cleaned = data.replace(/^data:[^;]+;base64,/, "").replace(/\s/g, "");
  const binary = atob(cleaned);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};

async function requireStaff(req: Request): Promise<Response | null> {
  const password = staffPassword();
  if (password.length < 12) return json({ error: "Staff password on the server is too short. Use at least 12 characters." }, 503);
  const ok = await verifySession(sessionFrom(req), password);
  if (!ok) return json({ error: "Staff login required" }, 401);
  return null;
}

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const action = String(body.action || "");

  try {
    const admin = adminClient();

    if (action === "login") {
      const password = staffPassword();
      if (password.length < 12) {
        return json({ error: "Staff password on the server is too short. Use at least 12 characters." }, 503);
      }
      const ip = clientIp(req);
      const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count } = await admin
        .from("staff_login_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip", ip)
        .eq("ok", false)
        .gte("created_at", since);
      if ((count ?? 0) >= 8) return json({ error: "Too many attempts. Try again in a few minutes." }, 429);

      const given = String(body.password || "");
      const ok = await passwordMatches(given, password);
      await admin.from("staff_login_attempts").insert({ ip, ok });
      await admin.from("staff_login_attempts").delete().lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
      if (!ok) return json({ error: "Wrong password." }, 401);
      const token = await issueSession(password);
      return json({ token, expires_in: 8 * 60 * 60 });
    }

    const denied = await requireStaff(req);
    if (denied) return denied;

    if (action === "list") {
      const { data, error } = await admin
        .from("events")
        .select("id, title, starts_at, ends_at, all_day, schedule_note, location, description, price_note, image_url, rsvp_url, recap, recap_image_url, status, published, updated_at")
        .order("starts_at", { ascending: false, nullsFirst: true });
      if (error) return json({ error: "Could not load events" }, 500);
      return json({ events: data || [] });
    }

    if (action === "delete") {
      const id = String(body.id || "");
      if (!UUID.test(id)) return json({ error: "Missing event" }, 400);
      const { data: files } = await admin.storage.from("event-images").list(id);
      if (files && files.length) {
        await admin.storage.from("event-images").remove(files.map((file) => `${id}/${file.name}`));
      }
      const { error } = await admin.from("events").delete().eq("id", id);
      if (error) return json({ error: "Could not delete that event" }, 500);
      return json({ ok: true });
    }

    if (action === "save") {
      const event = (body.event || {}) as Record<string, unknown>;
      const title = cleanText(event.title, 160);
      if (!title) return json({ error: "Title is required" }, 400);
      const starts = parseTime(event.starts_at);
      const ends = parseTime(event.ends_at);
      if (starts && ends && new Date(ends) < new Date(starts)) {
        return json({ error: "The end is before the start" }, 400);
      }
      const id = event.id ? String(event.id) : crypto.randomUUID();
      if (!UUID.test(id)) return json({ error: "Bad event id" }, 400);

      let imageUrl: string | null = null;
      let recapUrl: string | null = null;
      if (event.id) {
        const { data: existing } = await admin
          .from("events")
          .select("image_url, recap_image_url")
          .eq("id", id)
          .maybeSingle();
        imageUrl = existing?.image_url ?? null;
        recapUrl = existing?.recap_image_url ?? null;
      }

      async function storePhoto(raw: unknown, claimed: unknown, role: string): Promise<string | null> {
        const dataUrl = String(raw || "");
        if (!dataUrl) return null;
        const bytes = decodeImage(dataUrl);
        if (bytes.length > 4 * 1024 * 1024) throw new Error("Photos need to be under 4 MB");
        const mime = sniff(bytes, String(claimed || ""));
        if (!mime || !EXT[mime]) throw new Error("Use a JPEG, PNG, WebP, or GIF");
        const path = `${id}/${role}-${crypto.randomUUID()}.${EXT[mime]}`;
        const { error } = await admin.storage.from("event-images").upload(path, new Blob([bytes], { type: mime }), {
          contentType: mime,
          upsert: false
        });
        if (error) throw new Error("Could not store the photo");
        const { data } = admin.storage.from("event-images").getPublicUrl(path);
        return data.publicUrl;
      }

      if (event.clear_image) imageUrl = null;
      if (event.clear_recap_image) recapUrl = null;
      const uploadedCover = await storePhoto(event.image_base64, event.image_content_type, "cover");
      const uploadedRecap = await storePhoto(event.recap_image_base64, event.recap_image_content_type, "recap");
      if (uploadedCover) imageUrl = uploadedCover;
      if (uploadedRecap) recapUrl = uploadedRecap;

      const row = {
        id,
        title,
        starts_at: starts,
        ends_at: ends,
        all_day: event.all_day === true,
        schedule_note: cleanText(event.schedule_note, 200),
        location: cleanText(event.location, 300),
        description: cleanText(event.description, 8000),
        price_note: cleanText(event.price_note, 160),
        rsvp_url: cleanUrl(event.rsvp_url),
        recap: cleanText(event.recap, 8000),
        image_url: imageUrl,
        recap_image_url: recapUrl,
        published: event.published !== false,
        status: statusFor(starts, ends),
        updated_at: new Date().toISOString()
      };

      const { error } = await admin.from("events").upsert(row, { onConflict: "id" });
      if (error) return json({ error: "Could not save the event" }, 500);
      return json({ ok: true, id });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    const safe = message.startsWith("Link") || message.startsWith("Photos") || message.startsWith("Use a") || message.startsWith("Could not") || message.startsWith("That date") || message.startsWith("The end");
    console.error("admin-events", action, safe ? message : "failed");
    return json({ error: safe ? message : "Request failed" }, 400);
  }
});
