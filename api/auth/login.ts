import { redirect, baseUrl, json, type Req, type Res } from "../_lib/http.js";

/** GET /api/auth/login — kick off Discord OAuth. */
export default function handler(req: Req, res: Res): void {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) {
    json(res, 500, { error: "DISCORD_CLIENT_ID not configured" });
    return;
  }
  const redirectUri = `${baseUrl(req)}/api/auth/callback`;
  const url =
    "https://discord.com/api/oauth2/authorize?" +
    new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify",
    }).toString();
  redirect(res, url);
}
