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

export async function passwordMatches(given: string, expected: string): Promise<boolean> {
  if (!given || !expected) return false;
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  return bytesEqual(a, b);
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

export function staffPassword(): string {
  return Deno.env.get("STAFF_PASSWORD") || "";
}

export async function issueSession(password: string, ttlMs = 8 * 60 * 60 * 1000): Promise<string> {
  const payload = bytesToBase64Url(encoder.encode(JSON.stringify({
    exp: Date.now() + ttlMs,
    purpose: "staff"
  })));
  const sig = await hmacSha256(password, payload);
  return `${payload}.${sig}`;
}

export async function verifySession(token: string, password: string): Promise<boolean> {
  if (!token || !password || !token.includes(".")) return false;
  const dot = token.indexOf(".");
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return false;
  const expected = await hmacSha256(password, payload);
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
