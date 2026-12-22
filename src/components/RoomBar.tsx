import { useEffect, useRef, useState } from "react";
import { Flower2, Copy, Link2, Lock, LogOut, Users, X } from "lucide-react";
import type { useRoom } from "../hooks/useRoom";
import type { RoomAction, Snapshot } from "../lib/room";

interface Props {
  room: Snapshot;
  name: string;
  change: ReturnType<typeof useRoom>["change"];
  busy: boolean;
  notify: (message: string) => void;
}
type Question = { action: RoomAction; label: string; detail: string; memberId?: string };
export function RoomBar({ room, name, change, busy, notify }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const [question, ask] = useState<Question | null>(null);
  const [share, setShare] = useState("");
  useEffect(() => {
    if (question || share) sheet.current?.showModal();
  }, [question, share]);
  const [error, setError] = useState("");
  const members = room.members.filter((m) => m.active);
  const me = members.find((m) => m.id === room.me)!;
  async function copy(link = false) {
    const text = link ? location.origin + "/?room=" + room.code : room.code;
    try {
      await navigator.clipboard.writeText(text);
      notify(link ? "Invite link copied" : "Room code copied");
    } catch {
      setShare(text);
    }
  }
  async function run(action: RoomAction, memberId?: string) {
    const result = await change(action, { memberId });
    if (dialog.current?.open) setError(result ?? "");
    else if (result) notify(result);
    if (!result && action === "reset") dialog.current?.close();
  }
  return (
    <>
      <nav className="room-header flex items-center justify-between gap-2 bg-canvas px-3 sm:px-6 py-3 text-forest-950 text-sm font-semibold">
        <div className="hidden md:block truncate">
          <div className="font-display text-lg">{name}</div>
          <p className="text-xs text-forest-700 truncate">
            {me.name}
            {me.host ? " · Host" : ""}
          </p>
        </div>
        <div className="flex gap-1 sm:gap-3">
          <button
            aria-label="Copy room code"
            onClick={() => copy()}
            className="flex items-center gap-2 bg-forest-100 px-3 py-2.5 rounded-xl cursor-pointer tracking-widest"
          >
            {room.locked && <Lock size={13} />}
            {room.code}
            <Copy size={15} />
          </button>
          <button
            aria-label="Copy invite link"
            onClick={() => copy(true)}
            className="bg-forest-800 flex items-center gap-1.5 px-3 py-2.5 rounded-xl cursor-pointer text-white"
          >
            <Link2 size={16} />
            Invite
          </button>
        </div>
        <div className="flex items-center gap-1 sm:gap-4">
          <button
            aria-label="Room members and settings"
            onClick={() => dialog.current?.showModal()}
            className="flex items-center gap-2 hover:bg-forest-100 p-2 rounded-xl cursor-pointer"
          >
            <Users size={18} />
            <span className="hidden sm:inline">Room</span>
            {members.length}
          </button>
          <button
            disabled={busy}
            aria-label="Leave room"
            onClick={() =>
              ask({
                action: "leave",
                label: "Leave room",
                detail:
                  "Save the code " +
                  room.code +
                  " to rejoin from this browser. Other players can keep painting.",
              })
            }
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
        className="scroll-slim m-auto w-[94%] max-w-md rounded-3xl p-6 bg-canvas text-forest-950 backdrop:bg-black/65"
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
                  onClick={() =>
                    ask({
                      action: "remove",
                      label: "Remove guest",
                      detail:
                        m.name + " will lose access from this browser. Their petals will stay in the design.",
                      memberId: m.id,
                    })
                  }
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
                ask({
                  action: "reset",
                  label: "Reset Pookalam",
                  detail:
                    "This will clear every painted petal and reset the leaderboard for everyone. You can’t undo this.",
                })
              }
            >
              Reset Pookalam
            </button>
            <button
              className="text-red-800 py-3 cursor-pointer"
              onClick={() =>
                ask({
                  action: "close",
                  label: "Close room",
                  detail: "Everyone will leave the room and this code will stop working permanently.",
                })
              }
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
      <dialog
        ref={sheet}
        aria-labelledby="sheet-heading"
        aria-describedby="sheet-detail"
        onClose={() => {
          ask(null);
          setShare("");
        }}
        className="m-auto w-[92%] max-w-sm rounded-3xl bg-canvas p-6 text-forest-950 shadow-2xl backdrop:bg-forest-950/65 backdrop:backdrop-blur-sm"
      >
        <Flower2 className="mb-4 size-10 rounded-full bg-amber-100 p-2 text-orange-700" />
        <h2 id="sheet-heading" className="text-2xl font-semibold">
          {question ? question.label + "?" : "Share your room"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft break-words" id="sheet-detail">
          {question?.detail ?? "Select and copy the invitation to share it with friends."}
        </p>
        {share && (
          <input
            className="mt-4 w-full rounded-xl border border-forest-200 bg-white px-3 py-3"
            aria-label="Invitation"
            value={share}
            readOnly
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        )}
        <div className="mt-6 flex justify-end gap-2 text-sm font-semibold">
          <button
            className="cursor-pointer rounded-xl border border-forest-200 px-4 py-3 hover:bg-forest-50"
            onClick={() => sheet.current?.close()}
          >
            {question ? "Cancel" : "Done"}
          </button>
          {question && (
            <button
              disabled={busy}
              className="cursor-pointer rounded-xl bg-rose-800 px-4 py-3 text-white hover:bg-rose-900 disabled:opacity-50"
              onClick={() => {
                sheet.current?.close();
                void run(question.action, question.memberId);
              }}
            >
              {question.label}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
