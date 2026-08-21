import { setCookie, type Req, type Res } from "../_lib/http.js";
import { COOKIE } from "../_lib/auth.js";

/** POST /api/auth/logout — clear the session cookie. */
export default function handler(_req: Req, res: Res): void {
  setCookie(res, COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  res.statusCode = 204;
  res.end();
}
