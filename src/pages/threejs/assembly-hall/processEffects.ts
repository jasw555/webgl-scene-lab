import * as T from "three";
import { seed, tau } from "../../../shared/threejs/effects/math.ts";
import { mesh } from "../../../shared/threejs/effects/fabric.ts";
import type { Command, Operation } from "./kinematics.ts";
import type { Cycle } from "./cycle.ts";

// 在车身局部坐标内分别裁切顶面、侧围和门槛，三道行程与喷头共用进度。
export function coat(paint: T.MeshPhysicalMaterial): (c: Cycle, x: number, slot: number) => void {
  const bands = new T.Vector3();
  const axis = { value: 0 };
  paint.onBeforeCompile = (shader): void => {
    shader.uniforms.passes = { value: bands };
    shader.uniforms.originX = axis;
    shader.fragmentShader = "uniform vec3 passes; uniform float originX;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>", `#include <color_fragment>
      vec3 world = (vec4(-vViewPosition, 0.) * viewMatrix).xyz + cameraPosition;
      float u = clamp((world.x - originX) / 5. + .5,.015,.985);
      float z = abs(world.z - 8.8);
      float coverage = world.y < 1.54 ? passes.z - u :
        (world.y > 2.07 || (z < .74 && world.y > 1.63)) ? passes.x - u : passes.y - (1. - u);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006,.188,.208), smoothstep(-.014,.014,coverage));`);
  };
  return (c: Cycle, x: number, slot: number): void => {
    axis.value = x;
    if (slot === 0) bands.fromArray(c.bands);
    else bands.setScalar(slot > 0 ? 1 : 0);
  };
}

type Update = (cmd: Command, time: number) => void;

function sparks(tool: T.Group): Update {
  const buffer = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(52 * 6), 3);
  buffer.setAttribute("position", positions);
  const colors: number[] = [];
  for (let i = 0; i < 52; i++) colors.push(1, .94, .46, 1, .23, .018);
  buffer.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const lines = new T.LineSegments(buffer, new T.LineBasicMaterial({ vertexColors: true, transparent: true,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
  lines.frustumCulled = false;
  tool.add(lines);
  const flash = mesh(tool, new T.SphereGeometry(.048, 10, 8), new T.MeshBasicMaterial({ color: 0xfffddb, toneMapped: false }), 0, 0, 0, false);
  return (cmd: Command, t: number): void => {
    lines.visible = flash.visible = cmd.active;
    if (!cmd.active) return;
    flash.scale.setScalar(1.6 + .65 * Math.sin(t * 118));
    for (let i = 0; i < 52; i++) {
      const age = (t * 3.35 + i * .591) % 1;
      for (let j = 0; j < 2; j++) {
        const k = Math.max(0, age - j * .17);
        const d = k * (.37 + .19 * Math.sin(i * 41));
        positions.setXYZ(2 * i + j, d * Math.sin(11 * i), d * Math.cos(11 * i) - k * k * .48, d * .7);
      }
    }
    positions.needsUpdate = true;
  };
}

function mist(tool: T.Group): Update {
  const rand = seed(360);
  const samples = Array.from({ length: 170 }, (): number[] => [tau * rand(), .032 + .23 * rand(), rand()]);
  const g = new T.BufferGeometry();
  const p = new T.BufferAttribute(new Float32Array(samples.length * 3), 3);
  g.setAttribute("position", p);
  const points = new T.Points(g, new T.PointsMaterial({ color: 0x62dada, size: .023, opacity: .43, transparent: true, depthWrite: false }));
  points.frustumCulled = false;
  tool.add(points);
  return (cmd: Command, t: number): void => {
    points.visible = cmd.active;
    if (!cmd.active) return;
    samples.forEach(([a, r, phase]: number[], i: number): void => {
      const f = (phase + t * 3.8) % 1;
      p.setXYZ(i, Math.sin(a) * r * f, Math.cos(a) * r * f, -f * .345);
    });
    p.needsUpdate = true;
  };
}

export function processEffect(tool: T.Group, kind: Operation): Update {
  if (kind === "weld") return sparks(tool);
  if (kind === "paint") return mist(tool);
  if (kind !== "scan") return (): void => {};
  const fan = new T.BufferGeometry();
  fan.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0, -.92, -.56, 0, .28, -.54], 3));
  const laser = mesh(tool, fan, new T.MeshBasicMaterial({ color: 0x23dcff, side: T.DoubleSide, opacity: .36,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), 0, 0, 0, false);
  const trace = mesh(tool, new T.BoxGeometry(.018, 1.01, .018), new T.MeshBasicMaterial({ color: 0x3eeaff, toneMapped: false }), 0, -.41, -.43, false);
  trace.rotation.x = .45;
  return (cmd: Command): void => { laser.visible = trace.visible = cmd.active; };
}
