import { randomBytes, randomInt, createHash } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function createCode() {
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}
export function guestName(value: unknown) {
  if (typeof value !== "string") return "";
  const name = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  return name.length <= 32 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name) ? name : "";
}
export function issueSession() {
  const secret = randomBytes(32).toString("hex");
  return { secret, digest: digest(secret) };
}
function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function sessionDigest(req: IncomingMessage, code: string) {
  const token = req.headers.cookie
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("pookalam_" + code + "="))
    ?.split("=")[1];
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}
export function remember(res: ServerResponse, code: string, secret: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    "pookalam_" + code + "=" + secret + "; HttpOnly; Path=/api; SameSite=Lax; Max-Age=2592000" + secure,
  );
}
