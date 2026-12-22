import type { IncomingMessage, ServerResponse } from "node:http";
export type Req = IncomingMessage & { body?: unknown };
export type Res = ServerResponse;
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function json(res: Res, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "private, no-store");
  res.end(JSON.stringify(data));
}
export async function readBody(req: Req): Promise<Record<string, unknown>> {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") throw new Problem(415, "Send JSON.");
  let body = req.body;
  if (body === undefined) {
    let raw = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      raw += part;
      if (raw.length > 4096) throw new Problem(413, "Request too large.");
    }
    body = raw;
  }
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      throw new Problem(400, "Invalid JSON.");
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Problem(400, "Invalid request.");
  return body as Record<string, unknown>;
}
