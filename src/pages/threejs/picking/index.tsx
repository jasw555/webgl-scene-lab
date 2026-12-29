import { useState } from "react";
import { Edges, useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import { Floor } from "@/shared/threejs/ScenePrimitives";
import { ActionButton, SelectControl } from "@/shared/threejs/ExampleControls";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { example } from "./meta";

const PICK_OBJECTS = Array.from({ length: 9 }, (_, index: number) => ({ id: `object-${index + 1}`, name: `展品 ${String(index + 1).padStart(2, "0")}`, x: (index % 3 - 1) * 2.3, z: (Math.floor(index / 3) - 1) * 2.3, kind: index % 3, value: 12 + index * 7 }));

function PickObjects({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }): React.JSX.Element {
  const [hovered, setHovered] = useState<string | null>(null);
  useCursor(hovered !== null);
  // R3F 的 click 命中并不保证指针未拖动；容许 3px 轻微抖动，同时阻止后方物体收到同一次点击。
  const select = (event: ThreeEvent<MouseEvent>, id: string): void => { event.stopPropagation(); if (event.delta <= 3) onSelect(id); };
  return <>{PICK_OBJECTS.map((item) => <mesh key={item.id} position={[item.x, -0.45, item.z]} scale={hovered === item.id ? 1.08 : 1} castShadow onClick={(event): void => select(event, item.id)} onPointerOver={(event): void => { event.stopPropagation(); setHovered(item.id); }} onPointerOut={(): void => setHovered(null)}>
    {item.kind === 0 ? <boxGeometry args={[1.1, 1.1, 1.1]} /> : item.kind === 1 ? <sphereGeometry args={[0.7, 24, 16]} /> : <coneGeometry args={[0.72, 1.4, 5]} />}
    <meshStandardMaterial color={selected === item.id ? "#ffc17b" : hovered === item.id ? "#a6f7e8" : "#409cb7"} emissive={selected === item.id ? "#8e541f" : "#041423"} roughness={0.4} />
    {selected === item.id && <Edges color="#ffe7b1" />}
  </mesh>)}</>;
}

function PickingExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [selected, setSelected] = useState<string | null>(null);
  const item = PICK_OBJECTS.find((object): boolean => object.id === selected);
  return (
    <section className={layout.container} data-example={example.id} aria-label={`Three.js ${example.name}示例`}>
      <SceneCanvas shadows>
        <PickObjects selected={selected} onSelect={setSelected} />
        <Floor />
      </SceneCanvas>
      <ExampleOverlay engine="Three.js" {...example} onReset={onReset}
        status={item ? `${item.name}\n形状：${["盒体", "球体", "棱锥"][item.kind]}\n演示指标：${item.value}\n世界位置：(${item.x}, -0.45, ${item.z})` : "点击物体查看属性，也可以从下拉框选择。"}>
        <div className={layout.controls}>
          <SelectControl label="选择对象" value={selected ?? ""} options={[{ label: "未选择", value: "" }, ...PICK_OBJECTS.map((object) => ({ label: object.name, value: object.id }))]} onChange={(value: string): void => setSelected(value || null)} />
          <ActionButton onClick={(): void => setSelected(null)}>清空选择</ActionButton>
        </div>
      </ExampleOverlay>
      <footer className={layout.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example.name}</footer>
    </section>
  );
}

export default function PickingPage(): React.JSX.Element {
  return <ResettableScene scene={PickingExample} />;
}
