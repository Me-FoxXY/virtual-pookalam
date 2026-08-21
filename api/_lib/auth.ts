import { SignJWT, jwtVerify } from "jose";
import { getCookie, type Req } from "./http.js";

export const COOKIE = "atham_session";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "dev-insecure-secret-change-me-in-production",
);

export interface SessionUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export async function signSession(u: SessionUser): Promise<string> {
  return new SignJWT({ name: u.name, avatarUrl: u.avatarUrl })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(u.id)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      id: String(payload.sub),
      name: String(payload.name ?? "Malayali"),
      avatarUrl: (payload.avatarUrl as string | null) ?? null,
    };
  } catch {
    return null;
  }
}

export async function getUser(req: Req): Promise<SessionUser | null> {
  const token = getCookie(req, COOKIE);
  if (!token) return null;
  return verifySession(token);
}
