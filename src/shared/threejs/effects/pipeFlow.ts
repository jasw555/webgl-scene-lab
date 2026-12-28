// 管道着色与合批改编自 MIT 案例，许可见 public/licenses/subterra.txt。
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

interface TubeStyle {
  color: number;
  radius: number;
  sides: number;
  tension?: number;
  steps?: number;
}

/** 长管按世界距离推进，短冷却回路按整条路径的周期同步。 */
export type PipeStyle = TubeStyle & ({ interval: number } | { loops: number });
export interface PipeFlow {
  tube: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  seek(distance: number, gain: number, enabled: boolean, accent?: boolean): void;
}

/** 路径按流向排列。各段的 UV 用弧长标定，合批后短支路和长管道仍以相同速度流动。 */
export function createPipeFlow(parent: T.Object3D, paths: T.Vector3Tuple[][], style: PipeStyle): PipeFlow {
  const normalized = "loops" in style;
  const interval = normalized ? 1 / style.loops : style.interval;
  const pieces = paths.map((points: T.Vector3Tuple[]): T.TubeGeometry => {
    const curve = new T.CatmullRomCurve3(points.map((p: T.Vector3Tuple): T.Vector3 => new T.Vector3(...p)), false, "catmullrom", style.tension ?? .04);
    const length = normalized ? 1 : curve.getLength();
    const geometry = new T.TubeGeometry(curve, style.steps || Math.max(4, points.length * 6, Math.ceil(length * 2)), style.radius, style.sides, false);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * length);
    return geometry;
  });
  const geometry = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  const uniforms = {
    tone: { value: new T.Color(style.color) },
    distanceTravelled: { value: 0 },
    gain: { value: 1 },
    interval: { value: interval },
    arrows: { value: Number(!normalized) },
    flow: { value: 1 },
    accent: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;varying vec3 n,v;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;v=-eye.xyz;st=uv;gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `varying vec2 st;varying vec3 n,v;
    uniform float distanceTravelled,gain,interval,flow,accent,arrows;
    uniform vec3 tone;
    void main(){
      float x=fract((st.x-distanceTravelled)/interval);
      float phase=pow(x,4.)*(1.-smoothstep(.936,1.,x));
      float light=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
      vec3 c=tone*(.29+2.8*phase*flow+.64*light)+vec3(.57*pow(phase,4.)*flow+.12*light);
      float edge=abs(fract(st.y*3.)-.5);
      float arrow=abs(fract((st.x-distanceTravelled)/interval+edge*.18+.55)-.5);
      float chevron=(1.-smoothstep(.013,.039,arrow))*flow*arrows;
      c+=vec3(.79,.97,1.)*(chevron*(.24+1.4*accent)+accent*light*.44);
      gl_FragColor=vec4(gain*c,1.);
    }`,
  });
  const tube = new T.Mesh(geometry, mat);
  parent.add(tube);
  return {
    tube,
    seek(distance: number, gain: number, enabled: boolean, accent = false): void {
      uniforms.distanceTravelled.value = distance % interval;
      uniforms.gain.value = gain;
      uniforms.flow.value = Number(enabled);
      uniforms.accent.value = Number(accent);
    },
  };
}
