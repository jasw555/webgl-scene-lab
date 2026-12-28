import { ScenePlayer } from "@/shared/threejs/lab/ScenePlayer";
import { spec } from "./spec";

export default function RefineryExample(): React.JSX.Element {
  return <ScenePlayer spec={spec} />;
}
