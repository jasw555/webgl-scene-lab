import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { NumberControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { createMorphGeometry } from "./morphGeometry";
import { example } from "./meta";

interface MorphObjectProps { cube: number; wave: number; automatic: boolean; wireframe: boolean }

function MorphObject({ cube, wave, automatic, wireframe }: MorphObjectProps): React.JSX.Element {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => createMorphGeometry(), []);
  const elapsed = useRef(0);
  // 几何目标只构建一次；每帧只写两个 influence，顶点位置与法线混合在 GPU 完成。
  useEffect((): (() => void) => (): void => geometry.dispose(), [geometry]);
  useFrame((_state, delta: number): void => {
    const weights = mesh.current?.morphTargetInfluences;
    if (!weights) return;
    if (automatic) elapsed.current += Math.min(delta, 0.1);
    // 自动模式使波纹权重与立方体权重互补；手动模式允许两者独立叠加，几何包围体已覆盖该范围。
    weights[0] = automatic ? (Math.sin(elapsed.current) + 1) / 2 : cube;
    weights[1] = automatic ? (Math.cos(elapsed.current * 0.7) + 1) / 2 * (1 - weights[0]) : wave;
  });
  return <mesh ref={mesh} args={[geometry]}><meshStandardMaterial color="#77dce6" metalness={0.25} roughness={0.32} wireframe={wireframe} /></mesh>;
}

function MorphExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [cube, setCube] = useState(0.35);
  const [wave, setWave] = useState(0);
  const [automatic, setAutomatic] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas camera={[5, 3, 6]}>
        <MorphObject cube={cube} wave={wave} automatic={automatic} wireframe={wireframe} />
        <gridHelper args={[12, 18, "#31556e", "#1e3a4d"]} position={[0, -2.6, 0]} />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status={automatic ? "形状正在自动过渡。关闭自动混合可手动调整。" : "拖动滑块，分别调整立方体和波纹形态的权重。"}>
        <div className={layout.controls}>
          <NumberControl label="立方体目标权重" value={cube} min={0} max={1} step={0.01} onChange={setCube} />
          <NumberControl label="波纹目标权重" value={wave} min={0} max={1} step={0.01} onChange={setWave} />
          <ToggleControl label="自动混合变形" checked={automatic} onChange={setAutomatic} />
          <ToggleControl label="显示拓扑线框" checked={wireframe} onChange={setWireframe} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function MorphPage(): React.JSX.Element {
  return <ResettableScene scene={MorphExample} />;
}
