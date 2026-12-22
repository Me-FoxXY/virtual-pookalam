import { useRef, useState } from "react";
import { Copy, Link2, Lock, LogOut, Users, X } from "lucide-react";
import type { useRoom } from "../hooks/useRoom";
import type { RoomAction, Snapshot } from "../lib/room";

interface Props {
  room: Snapshot;
  name: string;
  change: ReturnType<typeof useRoom>["change"];
  busy: boolean;
  notify: (message: string) => void;
}
export function RoomBar({ room, name, change, busy, notify }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const members = room.members.filter((m) => m.active);
  const me = members.find((m) => m.id === room.me)!;
  async function copy(link = false) {
    const text = link ? location.origin + "/?room=" + room.code : room.code;
    try {
      await navigator.clipboard.writeText(text);
      notify(link ? "Invite link copied" : "Room code copied");
    } catch {
      window.prompt("Copy and share", text);
    }
  }
  async function run(action: RoomAction, warning?: string, memberId?: string) {
    if (warning && !window.confirm(warning)) return;
    const result = await change(action, { memberId });
    if (dialog.current?.open) setError(result ?? "");
    else if (result) notify(result);
    if (!result && action === "reset") dialog.current?.close();
  }
  return (
    <>
      <nav className="flex items-center justify-between gap-2 bg-canvas px-3 sm:px-6 py-3 text-forest-950 text-sm font-semibold">
        <div className="hidden md:block truncate">
          <div className="font-display text-lg">{name}</div>
          <p className="text-xs text-forest-700 truncate">
            {me.name}
            {me.host ? " · Host" : ""}
          </p>
        </div>
        <div className="flex gap-1 sm:gap-3">
          <button
            title="Copy room code"
            onClick={() => copy()}
            className="flex items-center gap-2 bg-forest-100 px-3 py-2.5 rounded-xl cursor-pointer tracking-widest"
          >
            {room.locked && <Lock size={13} />}
            {room.code}
            <Copy size={15} />
          </button>
          <button
            title="Copy invite link"
            onClick={() => copy(true)}
            className="bg-forest-800 flex items-center gap-1.5 px-3 py-2.5 rounded-xl cursor-pointer text-white"
          >
            <Link2 size={16} />
            Invite
          </button>
        </div>
        <div className="flex items-center gap-1 sm:gap-4">
          <button
            title="Room members and settings"
            onClick={() => dialog.current?.showModal()}
            className="flex items-center gap-2 hover:bg-forest-100 p-2 rounded-xl cursor-pointer"
          >
            <Users size={18} />
            <span className="hidden sm:inline">Room</span>
            {members.length}
          </button>
          <button
            disabled={busy}
            title="Leave room"
            onClick={() => run("leave", "Leave this room? Save your code to come back on this browser.")}
            className="flex items-center gap-2 cursor-pointer p-2 hover:bg-forest-100 rounded-xl"
          >
            <LogOut size={18} />
            <span className="hidden lg:inline">Leave</span>
          </button>
        </div>
      </nav>
      <dialog
        aria-label="Room settings"
        ref={dialog}
        className="m-auto w-[94%] max-w-md rounded-3xl p-6 bg-canvas text-forest-950 backdrop:bg-black/65"
      >
        <button
          className="float-right cursor-pointer"
          aria-label="Close settings"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h2 className="font-semibold text-xl">{name}</h2>
        <p className="text-xs mt-1">
          Room {room.code} · {room.locked ? "Locked" : "Open to guests with the code"}
        </p>
        <h3 className="mt-6 text-lg font-semibold">Participants ({members.length})</h3>
        {members.map((m) => (
          <div key={m.id} className="flex text-sm items-center gap-2 border-b border-forest-100 py-3">
            <span className="truncate">{m.name}</span>
            {m.id === me.id && <small>(you)</small>}
            {m.host ? (
              <span className="text-forest-600 ml-auto">Host</span>
            ) : (
              me.host && (
                <button
                  className="text-red-800 cursor-pointer ml-auto"
                  disabled={busy}
                  onClick={() => run("remove", "Remove " + m.name + " from this room?", m.id)}
                >
                  Remove
                </button>
              )
            )}
          </div>
        ))}
        {me.host && (
          <fieldset disabled={busy} className="grid gap-2 mt-6 text-sm font-semibold">
            <legend className="font-display text-lg mb-2">Host controls</legend>
            <button
              className="bg-forest-800 text-white py-3 rounded-xl cursor-pointer"
              onClick={() => run(room.locked ? "unlock" : "lock")}
            >
              {room.locked ? "Unlock room" : "Lock room"}
            </button>
            <button
              className="border border-forest-200 py-3 rounded-xl cursor-pointer"
              onClick={() =>
                run("reset", "Clear every painted petal and reset the leaderboard? This cannot be undone.")
              }
            >
              Reset Pookalam
            </button>
            <button
              className="text-red-800 py-3 cursor-pointer"
              onClick={() => run("close", "Permanently close this room for everyone?")}
            >
              Close room
            </button>
          </fieldset>
        )}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
      </dialog>
    </>
  );
}
