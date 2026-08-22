import { json, type Req, type Res } from "./_lib/http.js";
import { notifyCompletion } from "./_lib/discord.js";

/** GET /api/test-discord — test the Discord Bot / Webhook notification. */
export default async function handler(_req: Req, res: Res): Promise<void> {
  try {
    await notifyCompletion();
    json(res, 200, { success: true, message: "Test announcement triggered!" });
  } catch (error) {
    json(res, 500, { error: "failed to send test notification", detail: String(error) });
  }
}
