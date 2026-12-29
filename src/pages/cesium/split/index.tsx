import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";
import styles from "./index.module.scss";

export default function SplitPage(): React.JSX.Element {
  return <CesiumScene id="split" setup={setup}>
    {(values): React.JSX.Element => <div className={styles.splitLine} style={{ left: ((values.split ?? 0.5) * 100) + "%" }}><span>⇆</span></div>}
  </CesiumScene>;
}
