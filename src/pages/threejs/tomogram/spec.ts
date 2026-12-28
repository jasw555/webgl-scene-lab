/* SPDX-License-Identifier: MIT */
import * as T from "three";
import type { Context, Model, Point, Pose, SceneSpec, State, Target } from "../../../shared/threejs/lab/types.ts";
import { cubeSize, fieldMM, flaws, size, worldAt, type Flaw } from "./volume.ts";
import { flawSection, modes, setControl, setView } from "./slice.ts";
import { createTomogram } from "./raycast.ts";

const cameras: Pose[] = [
  [0, 0, 0, .62, .47, 13.7, 38],
  [0, 0, 0, 0, 1.57, 11.7, 39],
  [0, 0, 0, 0, 0, 11.8, 38],
  [0, 0, 0, Math.PI / 2, 0, 12.9, 38],
  [0, 0, 0, .43, .38, 10, 40],
];

function backdrop(scene: T.Scene): void {
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 st;
      void main() { st=uv; gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader: `varying vec2 st;
      void main() {
        vec2 d = (st-.5)*vec2(1.2,1.);
        vec3 tone = mix(vec3(.0006,.0018,.0052),vec3(.0116,.0307,.0529),exp(-dot(d,d)*4.));
        gl_FragColor=vec4(tone,1.);
      }`,
  }));
  quad.frustumCulled = false;
  quad.renderOrder = -100;
  scene.add(quad);
}

// 缺陷按真实体素位置定位。外圈扩展少许触控范围，透射模式保留缺陷自身的橙色。
function marker(scene: T.Scene, flaw: Flaw): T.Mesh {
  const radius = cubeSize * (flaw.radius + 1.5) / size;
  const sphere = new T.Mesh(new T.SphereGeometry(radius, 36, 24), new T.ShaderMaterial({
    uniforms: { partHighlight: { value: 0 } },
    depthTest: false, depthWrite: false, transparent: true,
    vertexShader: `varying vec3 n, eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec3 n, eye;uniform float partHighlight;
      void main(){
        float facing = abs(dot(normalize(n),normalize(eye)));
        float ring = 1.-smoothstep(.29,.44,facing);
        vec3 color=mix(vec3(1.3,.46,.11),vec3(.14,2.,2.4),partHighlight);
        gl_FragColor=vec4(color,ring*(.58+.42*partHighlight)+.1*partHighlight);
      }`,
  }));
  sphere.renderOrder = 3;
  sphere.position.fromArray(flaw.voxel.map(worldAt));
  scene.add(sphere);
  return sphere;
}

function create({ scene }: Context): Model {
  backdrop(scene);
  const scan = createTomogram(scene);
  const markers = flaws.map((flaw: Flaw): T.Mesh => marker(scene, flaw));
  const targets = markers.map((sphere: T.Mesh, index: number): Target => {
    const flaw = flaws[index];
    const at: Point = sphere.position.toArray();
    const diameter = 2 * flaw.radius * fieldMM / size;
    return {
      name: flaw.name,
      note: `等效直径 ${diameter} mm，体素位置（${flaw.voxel.join("，")}）。截面穿过缺陷中心，可调节方位角和仰角继续剖查。`,
      at, radius: 5.4, objects: [sphere], visible: (): boolean => sphere.visible,
      set: flawSection(flaw),
      pose: (): Pose => [...at, .19, .14, 5.4, 36],
    };
  });
  return {
    targets,
    camera(s: State): Pose { return [...cameras[s.view]]; },
    frame(s: State): void {
      scan.update(s.values, s.t);
      for (const [i, sphere] of markers.entries()) {
        sphere.visible = scan.intersects(sphere.position, flaws[i].radius * cubeSize / size);
      }
    },
    dispose: scan.dispose,
  };
}

export const spec: SceneSpec = {
  title: "工业 CT", english: "VOLUMETRIC INSPECTION",
  views: ["体绘制", "顶视", "正视", "侧视", "斜切"],
  controls: [
    { key: "mode", label: "模式", initial: 0, options: modes },
    { key: "depth", label: "截面偏移", initial: 0, min: -31, max: 31, step: .5, unit: "mm" },
    { key: "az", label: "方位角", initial: 20, min: -180, max: 180, unit: "°" },
    { key: "tilt", label: "仰角", initial: 18, min: -90, max: 90, unit: "°" },
    { key: "density", label: "吸收强度", initial: 34, min: 2, unit: "%" },
  ],
  lens: [.97, .18, 0], minDistance: 1.5, far: 130,
  create, onView: setView, onChange: setControl,
};
