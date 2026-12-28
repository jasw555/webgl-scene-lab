/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { mesh } from "../../../shared/threejs/effects/fabric.ts";

// 使用相同顶点属性描述内外涵。只构建真正参与渲染的带状面，气流方向由顶点着色器驱动。
export function airflow(scene: T.Scene, compact: boolean): {
  jet: T.Mesh;
  u: { clock: T.IUniform<number>; strength: T.IUniform<number>; gap: T.IUniform<number> };
} {
  const u = { height: { value: 768 }, clock: { value: 0 }, strength: { value: 1 }, gap: { value: 0 } };
  const g = new T.BufferGeometry();
  const points: number[] = [], idx: number[] = [];
  const steps = 104;
  for (let n = 0; n < (compact ? 30 : 51); n++) {
    for (let i = 0; i <= steps; i++) {
      const a = points.length / 3;
      points.push(i / steps, n, -1, i / steps, n, 1);
      if (i < steps) idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
  }
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(idx);
  const mat = new T.ShaderMaterial({
    uniforms: u, side: T.DoubleSide, blending: T.AdditiveBlending,
    transparent: true, depthWrite: false, forceSinglePass: true,
    vertexShader: `
 uniform float clock,strength,gap,height;
 varying float edge,alpha,heat,head;
 void main(){
   float u=position.x,n=position.y;
   edge=position.z;
   float core=1.-step(.5,mod(n,3.));
   float z=mix(5.5,-7.,u);
   float r=mix(1.34+.479*(.5+.5*cos(n*140.3)),.735+.106*sin(n*61.),core);
   r+=.156*smoothstep(2.11,4.,z);
   r+=.431*(1.-smoothstep(-3.,1.04,z))*(1.-core);
   r-=(1.-smoothstep(-5.7,-3.31,z))*.33*core;
   float a=fract(n*.618034)*2.29-.76+.143*sin(3.7*u+n)+.138*(1.-smoothstep(1.9,2.64,z));
   heat=core*(1.-smoothstep(-1.1,-.49,z));
   vec3 p=vec3(r*cos(a),r*sin(a),z+gap*mix(2.55,-2.32,smoothstep(.19,.75,u)));
   vec4 pt=modelViewMatrix*vec4(p,1.);
   float width=max(.015,-1.55*pt.z/(height*projectionMatrix[1][1]));
   pt.y+=edge*width;
   gl_Position=projectionMatrix*pt;
   float t=fract(u*2.54-clock*(.53+.29*core)+n*.3985);
   head=pow(t,7.);
   alpha=(.54+.46*strength)*smoothstep(0.,.095,u)*(1.-smoothstep(.82,1.,u));
   alpha*=(.36+.64*core+.19*cos(n))*sqrt(.015/width);
 }`,
    fragmentShader: `
 varying float edge,alpha,heat,head;
 void main(){
  vec3 col=mix(vec3(.035,.666,1.15),vec3(2.7,.49,.049),heat);
  gl_FragColor=vec4(col,(.085+head*.78)*alpha*(1.-edge*edge));
 }`,
  });
  const jet = mesh(scene, g, mat, 0, 0, 0, false);
  jet.frustumCulled = false;
  // 窄屏下的流线至少占约一个像素，同时降低加色强度，防止斜线闪烁。
  jet.onBeforeRender = (renderer: T.WebGLRenderer): void => { u.height.value = renderer.domElement.height; };
  return { jet, u };
}

export function studio(scene: T.Scene): void {
  const mat = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 st;
 void main(){
   vec2 a=st-vec2(.5,.593);
   float k=exp(-dot(a*a,vec2(6.1,7.99)));
   vec3 c=mix(vec3(.005,.012,.022),vec3(.078,.124,.161),k);
   float shadow=exp(-dot((a+vec2(.045,.271))*(a+vec2(.045,.271)),vec2(16.,216.)));
   c*=1.-shadow*.83;
   c+=vec3(.023,.021,.016)*max(0.,1.-2.*length(st-vec2(.25,.75)));
   vec2 u=gl_FragCoord.xy/57.;
   vec2 d=abs(fract(u-.5)-.5)/fwidth(u);
   c+=vec3(.004,.007,.009)*(1.-smoothstep(.22,1.,min(d.x,d.y)));
   c+=vec3(.019)*step(max(d.x,d.y),2.)*step(min(d.x,d.y),.62);
   gl_FragColor=vec4(c,1.);
 }`,
  });
  const backdrop = mesh(scene, new T.PlaneGeometry(2, 2), mat, 0, 0, 0, false);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
}
