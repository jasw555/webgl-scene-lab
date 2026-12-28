import { ScenePlayer } from "@/shared/threejs/lab/ScenePlayer";
import { spec } from "./spec";

export default function TideportExample(): React.JSX.Element {
  return <ScenePlayer spec={spec} />;
}
