import { useEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { DoubleSide, FrontSide, Plane, Vector3, type WebGLRenderer } from "three";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { NumberControl, SelectControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { example } from "./meta";

interface ClippedObjectsProps { position: number; axis: string; enabled: boolean; helper: boolean; doubleSided: boolean }

function enableLocalClipping(renderer: WebGLRenderer): () => void {
  // localClippingEnabled 是渲染器全局开关；离开本示例后恢复进入前的值，避免污染其他场景。
  const previous = renderer.localClippingEnabled;
  renderer.localClippingEnabled = true;
  return (): void => { renderer.localClippingEnabled = previous; };
}

function ClippedObjects({ position, axis, enabled, helper, doubleSided }: ClippedObjectsProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  // Plane 方程是 n·p + constant = 0；使用负轴法线，让 constant 直接等于该轴坐标。
  // 材质中的平面采用世界坐标，因此左右两个物体会被同一世界截面切开。
  const plane = useMemo(() => new Plane(new Vector3(axis === "x" ? -1 : 0, axis === "y" ? -1 : 0, axis === "z" ? -1 : 0), position), [axis, position]);
  const planes = useMemo((): Plane[] => enabled ? [plane] : [], [enabled, plane]);
  useEffect((): (() => void) => enableLocalClipping(gl), [gl]);
  const side = doubleSided ? DoubleSide : FrontSide;
  // 双面只让内部三角面可见，不生成封闭切口；这不是实体布尔运算或自动封口算法。
  return <>
    <mesh position={[-1.45, 0, 0]}><sphereGeometry args={[1.25, 64, 40]} /><meshStandardMaterial color="#58d8dd" roughness={0.3} metalness={0.15} side={side} clippingPlanes={planes} /></mesh>
    <mesh position={[1.45, 0, 0]}><torusKnotGeometry args={[0.85, 0.3, 192, 32]} /><meshStandardMaterial color="#f5a967" roughness={0.4} metalness={0.1} side={side} clippingPlanes={planes} /></mesh>
    <planeHelper args={[plane, 6, 0xffbd72]} visible={enabled && helper} />
    <gridHelper args={[12, 20, "#365368", "#1c3547"]} position={[0, -1.6, 0]} />
  </>;
}

function ClippingExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [position, setPosition] = useState(0.4);
  const [axis, setAxis] = useState("x");
  const [enabled, setEnabled] = useState(true);
  const [helper, setHelper] = useState(true);
  const [doubleSided, setDoubleSided] = useState(true);
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas camera={[6, 4, 7]}>
        <ClippedObjects position={position} axis={axis} enabled={enabled} helper={helper} doubleSided={doubleSided} />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status="材质使用局部裁剪平面；切口开放，双面模式可观察内部表面。">
        <div className={layout.controls}>
          <SelectControl label="裁剪方向" value={axis} options={[{ label: "X 轴", value: "x" }, { label: "Y 轴", value: "y" }, { label: "Z 轴", value: "z" }]} onChange={setAxis} />
          <NumberControl label="平面位置" value={position} min={-3} max={3} step={0.05} onChange={setPosition} />
          <ToggleControl label="启用剖切" checked={enabled} onChange={setEnabled} />
          <ToggleControl label="显示平面辅助线" checked={helper} onChange={setHelper} />
          <ToggleControl label="双面材质" checked={doubleSided} onChange={setDoubleSided} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function ClippingPage(): React.JSX.Element {
  return <ResettableScene scene={ClippingExample} />;
}
