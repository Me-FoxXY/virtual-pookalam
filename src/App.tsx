import {CarpetLayout} from "./components/CarpetLayout";
export default function App() {
  return <CarpetLayout user={{id:"local",name:"Guest"}} live={false} onSignOut={()=>location.reload()} />;
}
