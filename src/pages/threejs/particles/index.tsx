import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { PointMaterial } from "@react-three/drei";
import { AdditiveBlending, type Points } from "three";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { NumberControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { createGalaxyData } from "./galaxyData";
import { example } from "./meta";

interface GalaxyProps { count: number; size: number; speed: number; paused: boolean }

function Galaxy({ count, size, speed, paused }: GalaxyProps): React.JSX.Element {
  const points = useRef<Points>(null);
  const data = useMemo(() => createGalaxyData(count), [count]);
  // 位置/颜色缓冲只由数量决定；动画仅修改 Points 的模型矩阵，不逐帧重传数万个顶点。
  useFrame((_state, delta: number): void => {
    if (points.current && !paused) points.current.rotation.y += Math.min(delta, 0.1) * speed * 0.18;
  });
  return <points ref={points}>
    <bufferGeometry key={count}>
      <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
      <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
    </bufferGeometry>
    {/* 粒子使用加法混合叠亮；不写深度可避免透明点之间互相切出方形边缘。 */}
    <PointMaterial size={size} vertexColors transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} sizeAttenuation />
  </points>;
}

function ParticlesExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [count, setCount] = useState(12_000);
  const [size, setSize] = useState(0.035);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas camera={[7, 6, 8]} lighting={false}>
        <Galaxy count={count} size={size} speed={speed} paused={paused} />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status={`${count.toLocaleString()} 颗粒子 · 四旋臂星系 · ${paused ? "已暂停" : "旋转中"}`}>
        <div className={layout.controls}>
          <NumberControl label="粒子数量" value={count} min={2000} max={30_000} step={2000} onChange={setCount} />
          <NumberControl label="粒子大小" value={size} min={0.015} max={0.09} step={0.005} onChange={setSize} />
          <NumberControl label="旋转速度" value={speed} min={0.1} max={3} step={0.1} unit="×" onChange={setSpeed} />
          <ToggleControl label="暂停旋转" checked={paused} onChange={setPaused} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function ParticlesPage(): React.JSX.Element {
  return <ResettableScene scene={ParticlesExample} />;
}
