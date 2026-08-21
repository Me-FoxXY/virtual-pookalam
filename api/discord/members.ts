import { json, type Req, type Res } from "../_lib/http.js";

const MOCK = { total: 700, online: 12, source: "mock" };

/** GET /api/discord/members — returns Discord server presence count. */
export default async function handler(_req: Req, res: Res): Promise<void> {
  const guildId = process.env.DISCORD_GUILD_ID;
  if (!guildId) {
    json(res, 200, MOCK);
    return;
  }

  try {
    const response = await fetch(`https://discord.com/api/guilds/${guildId}/widget.json`);
    if (!response.ok) {
      json(res, 200, MOCK);
      return;
    }
    const data = (await response.json()) as { presence_count?: number };
    json(res, 200, {
      total: MOCK.total,
      online: data.presence_count ?? MOCK.online,
      source: "live",
    });
  } catch {
    json(res, 200, MOCK);
  }
}
