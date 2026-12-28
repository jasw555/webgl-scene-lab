import { Html } from "@react-three/drei";

export function Floor(): React.JSX.Element {
  // Three.js 平面默认位于 XY；绕 X 轴 -90° 后作为 XZ 地面。网格略抬高以免深度闪烁。
  return <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]} receiveShadow><planeGeometry args={[16, 16]} /><meshStandardMaterial color="#193047" roughness={0.9} /></mesh><gridHelper args={[16, 16, "#416378", "#2b475d"]} position={[0, -1.24, 0]} /></>;
}

export interface LabelProps {
  text: string;
  position: [number, number, number];
}

export function Label({ text, position }: LabelProps): React.JSX.Element {
  // 这里是说明文字而非可拾取对象；关闭鼠标命中，并限制层级使其始终低于控制面板。
  return <Html center position={position} style={{ pointerEvents: "none", whiteSpace: "nowrap", fontSize: 11, color: "#adc8d8", padding: "5px 9px", borderRadius: 4, background: "#081726cc" }} zIndexRange={[1, 0]}>{text}</Html>;
}
