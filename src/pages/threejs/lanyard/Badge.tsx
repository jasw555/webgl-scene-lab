import { useEffect, useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { CanvasTexture } from "three";
import { makeCardTexture } from "./artwork";
import { CLIP } from "./motion";

export interface BadgeProps {
  onPress: (event: ThreeEvent<PointerEvent>) => void;
}

export function Badge({ onPress }: BadgeProps): React.JSX.Element {
  const front = useMemo((): CanvasTexture => makeCardTexture(false), []);
  const back = useMemo((): CanvasTexture => makeCardTexture(true), []);
  const { gl } = useThree();
  useEffect((): (() => void) => (): void => { front.dispose(); back.dispose(); }, [back, front]);
  const hover = (cursor: string): void => {
    if (gl.domElement.style.cursor !== "grabbing") gl.domElement.style.setProperty("cursor", cursor);
  };
  return <group onPointerDown={onPress} onPointerOver={(): void => hover("grab")} onPointerOut={(): void => hover("")}>
    <RoundedBox args={[2.34, 3.12, .085]} radius={.04} smoothness={2}>
      <meshStandardMaterial color="#183267" metalness={.36} roughness={.23} />
    </RoundedBox>
    {[front, back].map((map, index): React.JSX.Element =>
      <mesh key={map.uuid} rotation-y={Math.PI * index} position-z={index ? -.044 : .044}>
        <planeGeometry args={[2.34, 3.12]} />
        <meshStandardMaterial map={map} roughness={.49} metalness={.06} alphaTest={.5} />
      </mesh>)}
    <mesh position={[0, CLIP - .11, 0]}>
      <torusGeometry args={[.135, .033, 12, 40]} />
      <meshStandardMaterial color="#dbf2ff" roughness={.2} metalness={.56} />
    </mesh>
    <RoundedBox args={[.31, .33, .135]} radius={.045} smoothness={2} position-y={1.62}>
      <meshStandardMaterial color="#94a7c9" roughness={.29} metalness={.5} />
    </RoundedBox>
    <mesh position={[0, 1.52, 0]} rotation-x={Math.PI / 2}>
      <cylinderGeometry args={[.055, .055, .149, 24]} />
      <meshStandardMaterial color="#172642" roughness={.25} metalness={.23} />
    </mesh>
  </group>;
}
