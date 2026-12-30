import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BallCollider, CuboidCollider, RigidBody, useBeforePhysicsStep, useRopeJoint, useSphericalJoint,
  type RapierRigidBody } from "@react-three/rapier";
import { DoubleSide, Quaternion, Vector3, type CanvasTexture } from "three";
import { makeRibbonTexture } from "./artwork";
import { Badge } from "./Badge";
import { CLIP, createStrap, LINK, PIN, REST, yawError } from "./motion";
import { useGrab } from "./useGrab";

export interface LanyardProps {
  back: boolean;
  flip: () => void;
  push: number;
  reduced: boolean;
}

export function Lanyard({ back, flip, push, reduced }: LanyardProps): React.JSX.Element {
  const fixed = useRef<RapierRigidBody>(null!);
  const first = useRef<RapierRigidBody>(null!);
  const second = useRef<RapierRigidBody>(null!);
  const tip = useRef<RapierRigidBody>(null!);
  const card = useRef<RapierRigidBody>(null!);
  const strap = useMemo((): ReturnType<typeof createStrap> => createStrap(), []);
  const rotation = useMemo((): Quaternion => new Quaternion(), []);
  const velocity = useMemo((): Vector3 => new Vector3(), []);
  const texture = useMemo((): CanvasTexture => makeRibbonTexture(), []);
  const { grab, press } = useGrab(card, flip);
  useRopeJoint(fixed, first, [[0, 0, 0], [0, 0, 0], LINK]);
  useRopeJoint(first, second, [[0, 0, 0], [0, 0, 0], LINK]);
  useRopeJoint(second, tip, [[0, 0, 0], [0, 0, 0], LINK]);
  useSphericalJoint(tip, card, [[0, 0, 0], [0, CLIP, 0]]);
  useEffect((): (() => void) => (): void => {
    strap.geometry.dispose();
    texture.dispose();
  }, [strap, texture]);
  useEffect((): void => {
    if (push) card.current.applyImpulse({ x: push % 2 ? 4.7 : -4.7, y: .45, z: .6 }, true);
  }, [push]);
  useEffect((): void => { card.current.wakeUp(); }, [back]);

  // 保持动态刚体，让关节始终参与约束。松开后沿用当时的线速度，避免切换刚体类型时丢失惯性。
  useBeforePhysicsStep((): void => {
    const body = card.current;
    if (!body || (body.isSleeping() && grab.current.pointer === null)) return;
    if (grab.current.pointer !== null) {
      velocity.copy(body.translation()).sub(grab.current.target).multiplyScalar(-24).clampLength(0, 12);
      body.setLinvel(velocity, true);
    }
    const spin = body.angvel();
    const error = yawError(rotation.copy(body.rotation()), back);
    // 模拟编织带的抗扭力，仅校准绕竖轴的角度，保留两个方向的自由摆动。
    const target = Math.max(-8, Math.min(8, error * 9));
    body.setAngvel({ x: spin.x, y: spin.y + (target - spin.y) * .22, z: spin.z }, false);
  });
  useFrame((): void => {
    if (!card.current || !first.current || !second.current) return;
    const points = strap.curve.points;
    points[0].set(0, PIN, 0);
    points[1].copy(first.current.translation());
    points[2].copy(second.current.translation());
    // 终点锁定金属环。即使快速拖动产生约束误差，织带也不会和工牌分离。
    points[3].set(0, CLIP, 0).applyQuaternion(rotation.copy(card.current.rotation())).add(card.current.translation());
    strap.update();
  });
  return <>
    <mesh geometry={strap.geometry} frustumCulled={false}>
      <meshBasicMaterial map={texture} side={DoubleSide} />
    </mesh>
    <RigidBody type="fixed" position={[0, PIN, 0]} ref={fixed}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[.176, .176, .14, 48]} />
        <meshStandardMaterial color="#94d1ff" metalness={.56} roughness={.24} />
      </mesh>
      <mesh position-z={.081}>
        <circleGeometry args={[.119, 48]} />
        <meshStandardMaterial color="#183592" metalness={.2} roughness={.36} />
      </mesh>
    </RigidBody>
    <RigidBody ref={first} position={[0, PIN - LINK, 0]} linearDamping={1.8}>
      <BallCollider args={[.06]} mass={.18} collisionGroups={0} />
    </RigidBody>
    <RigidBody ref={second} position={[0, PIN - 2 * LINK, 0]} linearDamping={1.8}>
      <BallCollider args={[.06]} mass={.18} collisionGroups={0} />
    </RigidBody>
    <RigidBody ref={tip} position={[0, PIN - 3 * LINK, 0]} linearDamping={1.8}>
      <BallCollider args={[.06]} mass={.18} collisionGroups={0} />
    </RigidBody>
    <RigidBody ref={card} position={[0, REST, 0]} linearVelocity={[reduced ? 0 : 1.3, 0, 0]}
      linearDamping={reduced ? 3.7 : .78} angularDamping={reduced ? 4 : 1.8}>
      <CuboidCollider args={[1.17, 1.56, .045]} mass={1} />
      <Badge onPress={press} />
    </RigidBody>
  </>;
}
