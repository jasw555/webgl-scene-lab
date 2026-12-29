import { useState } from "react";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor } from "@/shared/threejs/ScenePrimitives";
import { NumberControl, SelectControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { example } from "./meta";

function LightingExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [kind, setKind] = useState("spot");
  const [intensity, setIntensity] = useState(4);
  const [angle, setAngle] = useState(40);
  const [height, setHeight] = useState(5);
  const [shadow, setShadow] = useState(true);
  const position: [number, number, number] = [Math.cos(angle * Math.PI / 180) * 4, height, Math.sin(angle * Math.PI / 180) * 4];
  // 用 XZ 平面极坐标移动灯位；点光/聚光有距离衰减，所以演示强度做固定倍率便于肉眼比较。
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas lighting={false} shadows>
        <ambientLight intensity={0.3} />
        {kind === "directional" ? <directionalLight position={position} intensity={intensity} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-normalBias={0.03} /> : kind === "spot" ? <spotLight position={position} intensity={intensity * 30} angle={0.7} penumbra={0.35} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-normalBias={0.03} /> : <pointLight position={position} intensity={intensity * 35} castShadow={shadow} shadow-mapSize={[512, 512]} shadow-normalBias={0.03} />}
        <mesh position={position}><sphereGeometry args={[0.1, 12, 8]} /><meshBasicMaterial color="#ffe4a3" /></mesh>
        <mesh position={[-1.7, -0.25, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 2, 1.4]} /><meshStandardMaterial color="#6dcdd7" /></mesh><mesh position={[1.2, -0.1, 0]} castShadow receiveShadow><torusKnotGeometry args={[0.85, 0.28, 96, 16]} /><meshStandardMaterial color="#e0a47b" roughness={0.45} /></mesh>
        <Floor />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status="移动光源，观察地上阴影的方向和长度。">
        <div className={layout.controls}>
          <SelectControl label="光源类型" value={kind} options={[{ label: "聚光灯", value: "spot" }, { label: "平行光", value: "directional" }, { label: "点光源", value: "point" }]} onChange={setKind} />
          <NumberControl label="光照强度" min={0} max={8} step={0.1} value={intensity} onChange={setIntensity} />
          <NumberControl label="灯位方位" min={0} max={360} step={1} unit="°" value={angle} onChange={setAngle} />
          <NumberControl label="灯位高度" min={2} max={9} step={0.1} value={height} onChange={setHeight} />
          <ToggleControl label="投射阴影" checked={shadow} onChange={setShadow} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function LightingPage(): React.JSX.Element {
  return <ResettableScene scene={LightingExample} />;
}
