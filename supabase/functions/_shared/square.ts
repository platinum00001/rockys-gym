import { sha256, bytesEqual } from "./staff-auth.ts";

export async function verifySquareSignature(
  rawBody: string,
  signatureHeader: string,
  signatureKey: string,
  notificationUrl: string
): Promise<boolean> {
  if (!rawBody || !signatureHeader || !signatureKey || !notificationUrl) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(signatureKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(notificationUrl + rawBody)
  );
  let binary = "";
  const bytes = new Uint8Array(mac);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const expected = btoa(binary);
  const [a, b] = await Promise.all([sha256(expected), sha256(signatureHeader.trim())]);
  return bytesEqual(a, b);
}
