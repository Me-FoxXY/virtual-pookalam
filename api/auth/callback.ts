import { prisma } from "../_lib/prisma.js";
import { signSession, COOKIE } from "../_lib/auth.js";
import { redirect, baseUrl, query, setCookie, type Req, type Res } from "../_lib/http.js";

/** GET /api/auth/callback — exchange the OAuth code, upsert the member, set a session cookie. */
export default async function handler(req: Req, res: Res): Promise<void> {
  const code = query(req).get("code");
  const origin = baseUrl(req);
  if (!code) {
    redirect(res, "/");
    return;
  }
  const redirectUri = `${origin}/api/auth/callback`;

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID ?? "",
        client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });
    const token = (await tokenRes.json()) as { access_token?: string };
    if (!token.access_token) {
      redirect(res, "/?auth_error=token");
      return;
    }

    const meRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    const d = (await meRes.json()) as {
      id: string;
      username?: string;
      global_name?: string;
      avatar?: string | null;
    };

    const name = d.global_name || d.username || "Malayali";
    const avatarUrl = d.avatar ? `https://cdn.discordapp.com/avatars/${d.id}/${d.avatar}.png` : null;

    const profile = await prisma.profile.upsert({
      where: { discordId: d.id },
      create: { discordId: d.id, name, avatarUrl },
      update: { name, avatarUrl },
    });

    const jwt = await signSession({ id: profile.id, name, avatarUrl });
    setCookie(res, COOKIE, jwt, {
      httpOnly: true,
      secure: origin.startsWith("https"),
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect(res, "/");
  } catch {
    redirect(res, "/?auth_error=1");
  }
}
