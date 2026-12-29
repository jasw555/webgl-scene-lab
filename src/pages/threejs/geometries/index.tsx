import { useState } from "react";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor } from "@/shared/threejs/ScenePrimitives";
import { NumberControl, SelectControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { example } from "./meta";

function GeometryExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [shape, setShape] = useState("torus");
  const [detail, setDetail] = useState(2);
  const [wireframe, setWireframe] = useState(false);
  const [normal, setNormal] = useState(true);
  const [flat, setFlat] = useState(false);
  const segments = (detail + 1) * 8;
  // 细分数量通过 geometry.args 传给 R3F，参数变化时旧几何会被释放并重新构建。
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas shadows>
        <mesh castShadow>
          {shape === "torus" ? <torusKnotGeometry args={[0.9, 0.3, segments * 4, segments]} /> : shape === "sphere" ? <sphereGeometry args={[1.2, segments, segments]} /> : shape === "icosahedron" ? <icosahedronGeometry args={[1.25, detail]} /> : <boxGeometry args={[1.8, 1.8, 1.8, detail + 1, detail + 1, detail + 1]} />}
          {/* flatShading 属于 Shader 编译分支，切换时重建材质，而非只改变一个 JS 字段。 */}
          {normal ? <meshNormalMaterial key={String(flat)} wireframe={wireframe} flatShading={flat} /> : <meshStandardMaterial key={String(flat)} color="#69dccb" wireframe={wireframe} flatShading={flat} roughness={0.35} />}
        </mesh>
        <Floor />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status="法线颜色表示表面朝向，线框勾出三角面。">
        <div className={layout.controls}>
          <SelectControl label="几何类型" value={shape} options={[{ label: "环面结", value: "torus" }, { label: "球体", value: "sphere" }, { label: "二十面体", value: "icosahedron" }, { label: "盒体", value: "box" }]} onChange={setShape} />
          <NumberControl label="细分等级" value={detail} min={0} max={4} step={1} onChange={setDetail} />
          <ToggleControl label="法线着色" checked={normal} onChange={setNormal} />
          <ToggleControl label="显示线框" checked={wireframe} onChange={setWireframe} />
          <ToggleControl label="平面着色" checked={flat} onChange={setFlat} />
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function GeometriesPage(): React.JSX.Element {
  return <ResettableScene scene={GeometryExample} />;
}
