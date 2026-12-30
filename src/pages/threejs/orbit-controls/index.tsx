import { useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls as DreiOrbitControls } from "@react-three/drei";
import { Icon } from "@/shared/components/Icon";
import { ExampleHeading } from "@/shared/components/ExampleHeading";
import { DEFAULT_CANVAS_DPR, DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import {
  type IResettableControls,
  resetControls,
} from "@/shared/threejs/controls";
import { configureRenderer } from "@/shared/threejs/renderer";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import styles from "./index.module.scss";
import { example } from "./meta";

type IOrbitControlsApi = IResettableControls;

function OrbitControls(): React.JSX.Element {
  const controlsRef = useRef<IOrbitControlsApi | null>(null);

  const handleReset = useCallback((): void => {
    resetControls(controlsRef.current);
  }, []);

  return (
    <section className={styles.container} aria-label="OrbitControls 基础示例">
      <Canvas events={createCanvasEvents}
        className={styles.canvas}
        camera={{
          position: [5, 3.5, 6],
          fov: 50,
          near: 0.1,
          far: 100,
        }}
        dpr={DEFAULT_CANVAS_DPR}
        gl={DEFAULT_CANVAS_GL}
        onCreated={({ gl }) => {
          configureRenderer(gl);
        }}
        fallback={
          <div className={styles.canvasFallback} role="alert">
            当前浏览器无法创建 WebGL 画布，请尝试开启硬件加速。
          </div>
        }
      >
        <color attach="background" args={["#081321"]} />

        <ambientLight intensity={1.25} />

        <directionalLight
          position={[4, 6, 4]}
          intensity={3.2}
          color="#fff7e6"
        />

        <gridHelper
          args={[10, 10, "#31506a", "#1c3448"]}
          position={[0, 0, 0]}
        />

        <mesh position={[0, 0.85, 0]} rotation={[0.12, 0.35, 0.08]}>
          <boxGeometry args={[1.7, 1.7, 1.7]} />
          <meshStandardMaterial
            color="#63d5ff"
            roughness={0.28}
            metalness={0.12}
          />
        </mesh>

        <DreiOrbitControls
          ref={(instance) => {
            controlsRef.current = instance;
          }}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          enablePan
          enableZoom
          minDistance={2.8}
          maxDistance={14}
          minPolarAngle={Math.PI * 0.12}
          maxPolarAngle={Math.PI * 0.86}
          target={[0, 0.75, 0]}
          onUpdate={(controls) => {
            // 等 Drei 应用 target 后再保存，重置时才能回到立方体中心。
            controls.saveState();
          }}
        />
      </Canvas>

      <div className={styles.overlay}>
        <ExampleHeading engine="Three.js" name="OrbitControls" category={example.category}
          description="围绕立方体旋转、缩放或平移镜头，观察各面的光照。"
          tags={["Cube", "Light", "Camera", "Controls"]} />

        <aside className={styles.helpPanel} aria-label="镜头操作">
          <p><Icon name="orbit" />拖动旋转</p>
          <p><Icon name="zoom" /><span className={styles.mouse}>滚轮</span><span className={styles.touch}>双指</span>缩放</p>
          <p><Icon name="move" /><span className={styles.mouse}>右键</span><span className={styles.touch}>双指</span>平移</p>
          <button
            type="button"
            className={styles.resetButton}
            onClick={handleReset}
          >
            <Icon name="reset" />
            重置镜头
          </button>
        </aside>
      </div>
    </section>
  );
}

export default OrbitControls;
