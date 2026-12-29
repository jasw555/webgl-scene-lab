import { useState } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor, Label } from "@/shared/threejs/ScenePrimitives";
import { NumberControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { example } from "./meta";

function MaterialsExample({ onReset }: ExamplePageProps): React.JSX.Element {
  // 粗糙度/金属度是材质 uniform；清漆、透射跨越 0 时由 Three.js 的物理材质 setter 更新编译版本。
  // Environment 的 children 生成一次本地立方环境贴图，Lightformer 作为灯板被采样，无外部 HDR。
  const [roughness, setRoughness] = useState(0.22);
  const [metalness, setMetalness] = useState(0.7);
  const [coat, setCoat] = useState(0.8);
  const [transmission, setTransmission] = useState(0.88);
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas camera={[7, 4, 9]} shadows>
        <Environment resolution={128} frames={1}><Lightformer position={[0, 4, -2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} intensity={4} /><Lightformer position={[-4, 1, 0]} rotation={[0, Math.PI / 2, 0]} scale={[3, 5, 1]} color="#b0ddff" intensity={3} /><Lightformer position={[4, 2, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[2, 5, 1]} intensity={3} /></Environment>
        <mesh position={[-2.5, 0, 0]} castShadow><sphereGeometry args={[1, 48, 32]} /><meshStandardMaterial color="#ec9e72" roughness={0.65} metalness={0} /></mesh>
        <mesh castShadow><sphereGeometry args={[1, 48, 32]} /><meshPhysicalMaterial color="#70ccdf" metalness={metalness} roughness={roughness} clearcoat={coat} clearcoatRoughness={0.12} /></mesh>
        <mesh position={[2.5, 0, 0]}><sphereGeometry args={[1, 48, 32]} /><meshPhysicalMaterial color="#ccf4ff" roughness={0.06} transmission={transmission} thickness={1.2} ior={1.5} /></mesh>
        <mesh position={[2.5, 0, -1.4]}><torusKnotGeometry args={[0.55, 0.18, 72, 12]} /><meshStandardMaterial color="#f09167" /></mesh>
        <Label position={[-2.5, -0.9, 1.3]} text="塑料 · 参照" />
        <Label position={[0, -0.9, 1.3]} text="可调金属 / 清漆" />
        <Label position={[2.5, -0.9, 1.3]} text="透射玻璃" />
        <Floor />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status="调节金属度、粗糙度和清漆时看中间的球。右侧球体用来比较透射效果。">
        <div className={layout.controls}>
          <NumberControl label="金属度" min={0} max={1} step={0.01} value={metalness} onChange={setMetalness} />
          <NumberControl label="粗糙度" min={0} max={1} step={0.01} value={roughness} onChange={setRoughness} />
          <NumberControl label="清漆" min={0} max={1} step={0.01} value={coat} onChange={setCoat} />
          <NumberControl label="玻璃透射" min={0} max={1} step={0.01} value={transmission} onChange={setTransmission} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function MaterialsPage(): React.JSX.Element {
  return <ResettableScene scene={MaterialsExample} />;
}
