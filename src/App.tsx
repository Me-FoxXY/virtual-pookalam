import {CarpetLayout} from "./components/CarpetLayout";
import {useRoom} from "./hooks/useRoom";
const code=new URLSearchParams(location.search).get("room")?.trim().toUpperCase()??"";
export default function App(){
  const session=useRoom(code);
  if(session.loading) return <div className="grid h-full place-items-center">Opening your Pookalam…</div>;
  if(!session.room) return <div>{session.issue||"Join a room"}</div>;
  return <CarpetLayout key={session.room.generation} {...session}/>;
}
