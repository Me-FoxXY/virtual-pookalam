import type { RoomAction, Snapshot } from "./room";

export class RoomError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new RoomError(response.status, result?.error ?? "Room service unavailable.");
  return result;
}

export const readRoom = (code: string, since?: number) =>
  request<Snapshot | { unchanged: true }>(
    "/api/room?code=" + encodeURIComponent(code) + (since === undefined ? "" : "&since=" + since),
  );
export const send = (action: RoomAction, data: Record<string, unknown>) =>
  request<{ code: string }>("/api/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, action }),
  });
export const messageFor = (err: unknown) =>
  err instanceof RoomError ? err.message : "Connection failed. Please try again.";
