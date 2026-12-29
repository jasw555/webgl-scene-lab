import { useLocation } from "react-router-dom";
import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { example } from "./meta";
import { setup } from "./setup";
import { OffshoreOverlay } from "./OffshoreOverlay";

export default function OffshoreWindPage(): React.JSX.Element {
  const { search } = useLocation();
  return <FarmView key={search} search={search} />;
}

interface FarmViewProps {
  search: string;
}

function FarmView({ search }: FarmViewProps): React.JSX.Element {
  const viewer = useCesiumViewer(setup, { search, scene3DOnly: true });
  const { session } = viewer;
  return (
    <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={viewer.reset}>
      {session && !viewer.error && <OffshoreOverlay viewer={session.viewer} session={session.farm} />}
    </CesiumCanvas>
  );
}
