import { adminClient } from "./supabase-admin.ts";

const encoder = new TextEncoder();

export async function sha256(text: string): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return new Uint8Array(buf);
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* The staff credential. Preferred source is the ROCKYS_STAFF_PASSWORD function
   secret (at least 12 characters). If that secret is not set, the functions read
   a salted SHA-256 hash from public.rockys_settings, which only the service role
   can read. The plain password is never stored in the database or the repo.
   key = the HMAC key for staff sessions; changing the password logs everyone out. */
export type StaffCred = { salt: string; hash: string };

export async function staffCred(): Promise<StaffCred | null> {
  const env = Deno.env.get("ROCKYS_STAFF_PASSWORD") || "";
  if (env.length >= 12) {
    return { salt: "env", hash: toHex(await sha256("env:" + env)) };
  }
  const { data, error } = await adminClient()
    .from("rockys_settings")
    .select("key, value")
    .in("key", ["staff_password_salt", "staff_password_sha256"]);
  if (error || !data) return null;
  const map: Record<string, string> = {};
  for (const row of data as { key: string; value: string }[]) map[row.key] = row.value;
  const salt = map.staff_password_salt || "";
  const hash = (map.staff_password_sha256 || "").toLowerCase();
  if (salt.length < 16 || !/^[0-9a-f]{64}$/.test(hash)) return null;
  return { salt, hash };
}

export async function passwordMatches(given: string, cred: StaffCred | null): Promise<boolean> {
  if (!given || !cred) return false;
  const a = await sha256(toHex(await sha256(cred.salt + ":" + given)));
  const b = await sha256(cred.hash);
  return bytesEqual(a, b);
}

/* Settings flag (e.g. demo_mode). Env secret wins when set. */
export async function setting(key: string, envName: string): Promise<string> {
  const env = Deno.env.get(envName);
  if (env != null && env !== "") return env;
  const { data } = await adminClient().from("rockys_settings").select("value").eq("key", key).maybeSingle();
  return (data as { value?: string } | null)?.value ?? "";
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const pad = value.length % 4 === 0 ? "" : "=".repeat(4 - (value.length % 4));
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmacSha256(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function issueSession(cred: StaffCred, ttlMs = 8 * 60 * 60 * 1000): Promise<string> {
  const payload = bytesToBase64Url(encoder.encode(JSON.stringify({
    exp: Date.now() + ttlMs,
    purpose: "staff"
  })));
  const sig = await hmacSha256(cred.hash, payload);
  return `${payload}.${sig}`;
}

export async function verifySession(token: string, cred: StaffCred | null): Promise<boolean> {
  if (!token || !cred || !token.includes(".")) return false;
  const dot = token.indexOf(".");
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return false;
  const expected = await hmacSha256(cred.hash, payload);
  const [a, b] = await Promise.all([sha256(sig), sha256(expected)]);
  if (!bytesEqual(a, b)) return false;
  try {
    const json = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    return json.purpose === "staff" && typeof json.exp === "number" && json.exp > Date.now();
  } catch {
    return false;
  }
}

export function sessionFrom(req: Request): string {
  return req.headers.get("x-staff-session") || "";
}
