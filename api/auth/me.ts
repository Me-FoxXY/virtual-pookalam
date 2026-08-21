import { getUser } from "../_lib/auth.js";
import { json, type Req, type Res } from "../_lib/http.js";

/** GET /api/auth/me — current session user, or 401. */
export default async function handler(req: Req, res: Res): Promise<void> {
  const user = await getUser(req);
  if (!user) {
    json(res, 401, { error: "unauthenticated" });
    return;
  }
  json(res, 200, { id: user.id, name: user.name, avatarUrl: user.avatarUrl });
}
