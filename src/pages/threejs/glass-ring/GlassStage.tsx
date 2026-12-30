import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useFBO } from "@react-three/drei";
import { InstancedMesh, Mesh, Object3D, PerspectiveCamera, Raycaster, UnsignedByteType, Vector2, Vector3, type Texture } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeTiles, stepTile, type Tile } from "./lattice";
import { backdropFragment, glassFragment, glassVertex } from "./glass";

export interface GlassStageProps {
  dispersion: number;
  repulsion: number;
  flowing: boolean;
  pulse: number;
}

function fitCamera(camera: PerspectiveCamera, width: number, height: number, canvas: HTMLCanvasElement): void {
  const bottom = width < 480 || (width < 610 && height >= 480);
  const side = !bottom && (height < 490 || width < 920);
  const root = canvas.closest("section");
  const top = canvas.getBoundingClientRect().top;
  const start = bottom ? (root?.querySelector("header")?.getBoundingClientRect().bottom ?? top) - top : 0;
  const end = bottom ? (root?.querySelector("aside")?.getBoundingClientRect().top ?? (top + height)) - top : height;
  const offsetX = side ? Math.min(132, width * .2) : 0;
  const offsetY = bottom ? (height - start - end) / 2 : side ? -height * .09 : -height * .035;
  const space = bottom ? Math.max(100, end - start) * 1.13 : height * (side ? .68 : .88);
  camera.zoom = Math.min(space, (width - 2 * offsetX) * 1.04) / height * 1.16;
  camera.setViewOffset(width, height, offsetX, offsetY, width, height);
}

function usePointerRay(): { pointer: Vector2; active: boolean; ray: Raycaster } {
  const canvas = useThree((state): HTMLCanvasElement => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const input = useMemo(() => ({ pointer: new Vector2(), active: false, ray: new Raycaster() }), []);
  useEffect((): (() => void) => {
    const move = (event: PointerEvent): void => {
      if (!event.isPrimary) return;
      const rect = canvas.getBoundingClientRect();
      input.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      input.active = true;
      invalidate();
    };
    const clear = (): void => { input.active = false; invalidate(); };
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", clear);
    canvas.addEventListener("pointercancel", clear);
    return (): void => {
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", clear);
      canvas.removeEventListener("pointercancel", clear);
    };
  }, [canvas, input, invalidate]);
  return input;
}

function updateGrid(grid: InstancedMesh, tiles: Tile[], matrix: Object3D, force: Vector3,
  ray: Raycaster | null, repulsion: number, pulse: number, time: number, dt: number): void {
  tiles.forEach((tile, index): void => {
    const { origin, phase, size, offset } = tile;
    if (ray) {
      ray.ray.closestPointToPoint(origin, force);
      force.sub(origin).negate();
      force.setLength(repulsion * .7 * Math.max(0, 1 - force.length() / .88) ** 2);
    } else force.set(0, 0, 0);
    force.z += pulse * Math.cos(origin.length() * 5 - 12 * time);
    stepTile(tile, force, dt);
    matrix.position.copy(origin).add(offset);
    matrix.position.z += .085 * Math.sin(phase + time);
    matrix.rotation.set(.24 + offset.y, -.38 + offset.x * 1.3, .11 * Math.sin(phase + time));
    matrix.scale.setScalar(size);
    matrix.updateMatrix();
    grid.setMatrixAt(index, matrix.matrix);
  });
  grid.instanceMatrix.needsUpdate = true;
}

interface GlassState {
  uniforms: {
    sceneImage: { value: Texture };
    pointer: { value: Vector3 };
    dispersion: { value: number };
    aspect: { value: number };
    strength: { value: number };
    clockTime: { value: number };
  };
  advance: (dt: number, flowing: boolean, strength: number, dispersion: number, aspect: number) => void;
}

function glassState(texture: Texture): GlassState {
  const uniforms = {
    sceneImage: { value: texture }, dispersion: { value: 0 }, aspect: { value: 1 },
    pointer: { value: new Vector3() }, strength: { value: 0 }, clockTime: { value: 0 },
  };
  function advance(dt: number, flowing: boolean, strength: number, dispersion: number, aspect: number): void {
    if (flowing) uniforms.clockTime.value += dt;
    uniforms.strength.value += (strength - uniforms.strength.value) * (1 - Math.exp(-14 * dt));
    uniforms.dispersion.value = dispersion;
    uniforms.aspect.value = aspect;
  }
  return { uniforms, advance };
}

export function GlassStage({ dispersion, flowing, repulsion, pulse }: GlassStageProps): React.JSX.Element {
  const glass = useRef<Mesh>(null);
  const grid = useRef<InstancedMesh>(null);
  const input = usePointerRay();
  const burst = useRef(0);
  const { camera, gl, size: { width, height }, invalidate, setFrameloop } = useThree();
  const scale = Math.min(1, 990 / Math.max(width, height));
  const image = useFBO(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)), { type: UnsignedByteType });
  const tiles = useMemo((): Tile[] => makeTiles(), []);
  const box = useMemo((): RoundedBoxGeometry => new RoundedBoxGeometry(1, 1, 1, 1, .09), []);
  const matrix = useMemo((): Object3D => new Object3D(), []);
  const force = useMemo((): Vector3 => new Vector3(), []);
  const { uniforms, advance } = useMemo((): GlassState => glassState(image.texture), [image]);

  useLayoutEffect((): (() => void) | undefined => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const fit = (): void => {
      fitCamera(camera, width, height, gl.domElement);
      invalidate();
    };
    fit();
    const observer = new ResizeObserver(fit);
    gl.domElement.closest("section")?.querySelectorAll("header, aside").forEach((el): void => observer.observe(el));
    return (): void => observer.disconnect();
  }, [camera, gl, width, height, invalidate]);
  useEffect((): void => {
    setFrameloop(flowing ? "always" : "demand");
    invalidate();
  }, [flowing, setFrameloop, invalidate]);
  useLayoutEffect((): void => {
    tiles.forEach((tile, index): void => { grid.current?.setColorAt(index, tile.color); });
  }, [tiles]);
  useEffect((): (() => void) => (): void => box.dispose(), [box]);
  useEffect((): void => { if (pulse) burst.current = .68; invalidate(); }, [pulse, invalidate]);
  useFrame(({ scene }, delta): void => {
    if (!glass.current || !grid.current) return;
    const dt = Math.min(delta, .055);
    const strength = input.active ? repulsion : 0;
    advance(dt, flowing, strength, dispersion, width / height);
    if (input.active) {
      input.ray.setFromCamera(input.pointer, camera);
      input.ray.ray.closestPointToPoint(force.set(0, 0, 0), uniforms.pointer.value);
    }
    burst.current *= Math.exp(-3.8 * dt);
    updateGrid(grid.current, tiles, matrix, force, input.active ? input.ray : null,
      repulsion, burst.current, uniforms.clockTime.value, dt);
    if (!flowing && (burst.current > .001 || Math.abs(strength - uniforms.strength.value) > .001
      || tiles.some((tile): boolean => tile.velocity.lengthSq() > .0001))) invalidate();
    // 先渲染不含玻璃的方阵，再用同帧的纹理折射，避免递归采样。
    const previous = gl.getRenderTarget();
    glass.current.visible = false;
    gl.setRenderTarget(image);
    gl.render(scene, camera);
    gl.setRenderTarget(previous);
    glass.current.visible = true;
  });
  return <>
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial depthWrite={false} vertexShader="varying vec2 pos; void main(){pos=position.xy; gl_Position=vec4(pos,.999,1.);}"
        fragmentShader={backdropFragment} />
    </mesh>
    <hemisphereLight args={["#f5fcff", "#4754ab", 1.6]} />
    <directionalLight position={[-4, 4, 2]} intensity={3.2} />
    <directionalLight position={[3, 1, -1]} color="#ffab85" intensity={3.5} />
    <instancedMesh ref={grid} args={[box, undefined, tiles.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={.25} metalness={.48} />
    </instancedMesh>
    <mesh ref={glass}>
      <torusGeometry args={[1.34, .42, 56, 180]} />
      <shaderMaterial uniforms={uniforms} vertexShader={glassVertex} fragmentShader={glassFragment} />
    </mesh>
    <OrbitControls makeDefault enablePan={false} minDistance={4.4} maxDistance={11}
      minPolarAngle={.35} maxPolarAngle={Math.PI - .35} enableDamping />
  </>;
}
