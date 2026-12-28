// 流光着色器改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import { AdditiveBlending, CatmullRomCurve3, Mesh, ShaderMaterial, TubeGeometry, type Vector3 } from "three";

export interface FlowPath {
  mesh: Mesh<TubeGeometry, ShaderMaterial>;
  /** 返回是否还需要为淡入淡出绘制下一帧。 */
  update(deltaSeconds: number, active: boolean, running: boolean, reduced: boolean, progress?: number): boolean;
  dispose(): void;
}

/** 沿三维曲线传播的脉冲和光点。通过设备内部时仍可从外部观察能量方向。 */
export function createFlowPath(points: Vector3[], expanded = points, radius = 0.085): FlowPath {
  const time = { value: 0 };
  const opacity = { value: 0 };
  const amount = { value: 0 };
  const tube = (nodes: Vector3[]): TubeGeometry => new TubeGeometry(new CatmullRomCurve3(nodes), 150, radius, 10, false);
  const geometry = tube(points);
  // 仅在初始化时采样两种姿态，顶点在 GPU 中插值，拖动时无需重建曲线。
  const end = points === expanded ? geometry : tube(expanded);
  geometry.setAttribute("destination", end.getAttribute("position"));
  const material = new ShaderMaterial({
    uniforms: { uTime: time, uOpacity: opacity, uProgress: amount },
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
    vertexShader: `
      attribute vec3 destination;
      uniform float uProgress;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(position, destination, uProgress), 1.);
      }`,
    fragmentShader: `
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        float t = vUv.x * 9. - uTime * .65;
        float pulse = pow(fract(t), 6.);
        float spark = pow(fract(t * 6.), 12.);
        gl_FragColor = vec4(vec3(.10, .91, 1.) + pulse * .7, (.22 + pulse * .78 + spark * .35) * uOpacity);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.visible = false;
  function update(delta: number, active: boolean, running: boolean, reduced: boolean, progress = 0): boolean {
    amount.value = progress;
    const target = Number(active);
    const deltaOpacity = target - opacity.value;
    const step = delta * 4;
    opacity.value = reduced || Math.abs(deltaOpacity) <= step ? target : opacity.value + Math.sign(deltaOpacity) * step;
    mesh.visible = opacity.value > 0;
    if (mesh.visible && running && !reduced) time.value += delta;
    return opacity.value !== target;
  }
  return { mesh, update, dispose(): void { geometry.dispose(); material.dispose(); } };
}
