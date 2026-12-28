import { ScenePlayer } from "@/shared/threejs/lab/ScenePlayer";
import { spec } from "./spec";

export default function HydroWorksExample(): React.JSX.Element {
  return <ScenePlayer spec={spec} />;
}
