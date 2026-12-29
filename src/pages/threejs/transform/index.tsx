import { useMemo, useState } from "react";
import { Group } from "three";
import { ExampleLayout } from "@/shared/threejs/ExampleLayout";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor } from "@/shared/threejs/ScenePrimitives";
import { SelectControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { TransformGizmo } from "./TransformGizmo";

function TransformExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [mode, setMode] = useState<"translate" | "rotate" | "scale">("translate");
  const [local, setLocal] = useState(false);
  const [snap, setSnap] = useState(false);
  const [readout, setReadout] = useState("拖动彩色轴向手柄编辑物体。操作手柄时相机控制会自动暂停。");
  const [object] = useState((): Group => new Group());
  // 编辑对象与读数共用同一个稳定的 Group，控制面板更新不会重建网格。
  const editableObject = useMemo((): React.JSX.Element => <primitive object={object}><mesh castShadow><boxGeometry args={[1.8, 1.4, 1.2]} /><meshStandardMaterial color="#53b7c4" roughness={0.35} /></mesh><mesh position={[0.7, 0.8, 0.4]} castShadow><sphereGeometry args={[0.32, 20, 16]} /><meshStandardMaterial color="#f0b07c" /></mesh></primitive>, [object]);
  const report = (): void => {
    const group = object;
    const format = (values: number[]): string => values.map((value: number): string => value.toFixed(2)).join(", ");
    setReadout(`位置：${format(group.position.toArray())}\n旋转：${format([group.rotation.x, group.rotation.y, group.rotation.z].map((value: number): number => value * 180 / Math.PI))}°\n缩放：${format(group.scale.toArray())}`);
  };
  return <ExampleLayout id="transform" onReset={onReset} status={readout} controls={<>
    <SelectControl label="编辑模式" value={mode} options={[{ label: "平移", value: "translate" }, { label: "旋转", value: "rotate" }, { label: "缩放", value: "scale" }]} onChange={(value: string): void => { if (value === "translate" || value === "rotate" || value === "scale") setMode(value); }} /><ToggleControl label="使用局部坐标" checked={local} onChange={setLocal} /><ToggleControl label="吸附（0.5 / 15° / 0.25）" checked={snap} onChange={setSnap} />
  </>}><SceneCanvas shadows>{editableObject}<TransformGizmo object={object} mode={mode} local={local} snap={snap} onObjectChange={report} /><Floor /></SceneCanvas></ExampleLayout>;
}

export default function TransformPage(): React.JSX.Element {
  return <ResettableScene scene={TransformExample} />;
}
