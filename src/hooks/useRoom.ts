import { useCallback, useEffect, useState } from "react";
import { useCarpetStore } from "../lib/carpetStore";
import { readRoom, RoomError, send, messageFor } from "../lib/api";
import type { RoomAction } from "../lib/room";

export function useRoom(code: string) {
  const room = useCarpetStore((s) => s.room);
  const [loading, setLoading] = useState(!!code);
  const [ended, setEnded] = useState(false);
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    async (poll = false) => {
      try {
        const current = useCarpetStore.getState().room;
        const snapshot = await readRoom(code, poll && current?.code === code ? current.revision : undefined);
        if (!("unchanged" in snapshot)) useCarpetStore.getState().receive(snapshot);
        setIssue("");
      } catch (error) {
        if (error instanceof RoomError && [400, 401, 403, 404, 410].includes(error.status)) {
          setEnded(true);
          setIssue(error.status === 401 && !useCarpetStore.getState().room ? "" : error.message);
        } else setIssue("Connection interrupted. Reconnecting…");
      } finally {
        setLoading(false);
      }
    },
    [code],
  );

  useEffect(() => {
    if (!code || ended) return;
    let disposed = false;
    let timer: number;
    const poll = async () => {
      await refresh(true);
      if (!disposed) timer = window.setTimeout(poll, 2000);
    };
    void poll();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [refresh, code, ended]);

  const change = useCallback(
    async (action: RoomAction, data: Record<string, unknown> = {}) => {
      setBusy(true);
      try {
        await send(action, { ...data, code, generation: room?.generation });
        if (action === "leave" || action === "close") {
          location.replace("/");
          return;
        }
        await refresh();
      } catch (e) {
        if (e instanceof RoomError && e.status === 409) await refresh();
        return messageFor(e);
      } finally {
        setBusy(false);
      }
    },
    [code, refresh, room?.generation],
  );
  return { room: ended ? null : room, loading, issue, busy, change };
}
