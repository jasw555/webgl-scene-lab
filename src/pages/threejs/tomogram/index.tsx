import { ScenePlayer } from "@/shared/threejs/lab/ScenePlayer";
import { spec } from "./spec";

export default function TomogramExample(): React.JSX.Element {
  return <ScenePlayer spec={spec} />;
}
