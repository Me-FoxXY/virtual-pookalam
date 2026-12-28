import { Lobby } from "./components/Lobby";
import { rememberName } from "./lib/displayName";
import { lazy, Suspense, useEffect } from "react";
import { useRoom } from "./hooks/useRoom";
const CarpetLayout = lazy(async () => ({
  default: (await import("./components/CarpetLayout")).CarpetLayout,
}));
const code = new URLSearchParams(location.search).get("room")?.trim().toUpperCase() ?? "";
export default function App() {
  const session = useRoom(code);
  // A returning guest may already have a different name in this room.
  const room = session.room;
  const displayName = room?.members.find((member) => member.id === room.me)?.name;
  useEffect(() => {
    if (displayName) rememberName(displayName);
  }, [displayName]);
  if (session.loading) return <div className="grid h-full place-items-center">Opening your Pookalam…</div>;
  if (!session.room) return <Lobby invite={code} issue={session.issue} />;
  return (
    <Suspense fallback={<div className="grid h-full place-items-center">Preparing the flowers…</div>}>
      <CarpetLayout key={session.room.generation} {...session} room={session.room} />
    </Suspense>
  );
}
