import { useState } from "react";
import { OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { ExampleLayout } from "@/shared/threejs/ExampleLayout";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor, Label } from "@/shared/threejs/ScenePrimitives";
import { NumberControl, SelectControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";

function CamerasExample({ onReset }: ExamplePageProps): React.JSX.Element {
  // makeDefault 在挂载时替换 R3F 当前相机、卸载时还原；OrbitControls 自动使用最新相机。
  // 正交相机的 zoom 控制单位场景长度对应的像素比例，fov 只影响透视相机。
  const [kind, setKind] = useState("perspective");
  const [fov, setFov] = useState(45);
  const [zoom, setZoom] = useState(55);
  return <ExampleLayout id="cameras" onReset={onReset} status={kind === "perspective" ? "三个立方体边长相同。透视相机呈现近大远小，视场角越大透视越明显。" : "正交相机中同尺寸物体不随距离缩小，常用于工程图和等轴视图。"} controls={<>
    <SelectControl label="投影方式" value={kind} options={[{ label: "透视相机", value: "perspective" }, { label: "正交相机", value: "orthographic" }]} onChange={setKind} />{kind === "perspective" ? <NumberControl label="垂直视场角" value={fov} min={20} max={85} step={1} unit="°" onChange={setFov} /> : <NumberControl label="正交缩放" value={zoom} min={25} max={110} step={1} onChange={setZoom} />}
  </>}><SceneCanvas camera={[7, 5, 9]} shadows>
    {kind === "perspective" ? <PerspectiveCamera makeDefault position={[7, 5, 9]} fov={fov} near={0.1} far={100} /> : <OrthographicCamera makeDefault position={[7, 5, 9]} zoom={zoom} near={0.1} far={100} />}
    {[-1, 0, 1].map((index: number) => <group key={index} position={[index * 2, -0.5, index * 2.5]}><mesh castShadow><boxGeometry args={[1.5, 1.5, 1.5]} /><meshStandardMaterial color={index === -1 ? "#5bcbbf" : index === 0 ? "#619ad8" : "#e5aa74"} /></mesh><Label text="边长 1.5" position={[0, 1.1, 0]} /></group>)}<Floor />
  </SceneCanvas></ExampleLayout>;
}

export default function CamerasPage(): React.JSX.Element {
  return <ResettableScene scene={CamerasExample} />;
}
