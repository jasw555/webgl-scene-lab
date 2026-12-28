/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal } from '../../../shared/threejs/effects/fabric.ts';
import { seed } from '../../../shared/threejs/effects/math.ts';
import type { Context, Frame, Metrics } from './network.ts';

export interface Detention {
  basin: T.Group;
  update(s: Frame, m: Metrics): void;
}

interface WaterUniforms extends Record<string, T.IUniform<number>> {
  time: T.IUniform<number>;
  flow: T.IUniform<number>;
}

function reservoir(ctx: Context): T.Group {
  const basin = mount(ctx.scene, 18.5, -12.16, 7.1);
  const b = ctx.fabric.batch(basin);
  for (const d of [-1, 1]) {
    b.box(6.54 * d, 2.32, 0, 0.37, 4.86, 8.73, 0x737e82);
    b.box(6.54 * d, 4.82, 0, 0.63, 0.25, 8.93, 0xa3bcc5);
    b.box(0, 4.76, 4.23 * d, 13.43, 0.24, 0.33, 0x849aa9);
  }
  b.box(0, 2.33, -4.21, 13.21, 4.74, 0.39, 0x304353);
  b.box(0, -0.04, 0, 13.62, 0.31, 8.44, 0x284857);
  const glass = metal(0x3e839e, 0.3, 0.12, { transparent: true, opacity: 0.31 });
  b.box(0, 2.31, 4.21, 12.69, 4.66, 0.19, glass);
  for (let i = -3; i <= 3; i++) b.box(i * 1.995, 2.26, 4.29, 0.16, 4.83, 0.2, 0x8ea9b9);
  for (let k = 0; k < 10; k++) {
    b.box(-6.08, 0.3 + 0.441 * k, 4.49, k % 5 ? 0.41 : 0.64, 0.044, 0.04, 0xf2fbfb);
  }
  for (let h = 0; h < 2; h++) {
    b.disc(3.49 - h * 5.16, 3.64, -3.96, 0.64, 0.32, 0x182738, 24, Math.PI / 2);
    b.hoop(3.49 - h * 5.16, 3.64, -3.76, 0.57, 0.11, 0xa6aeb7);
  }
  b.flush();
  return basin;
}

// 两个进水口的波纹分别向外衰减，叠加在水面自身的起伏上。
function waterSurface(basin: T.Group, uniforms: WaterUniforms): T.Mesh {
  const surfaceMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,flow;
    varying vec3 pt;
    void main(){
     vec3 p=position;
     float wave=sin(p.x*4.1+time*2.2)*.038+sin(p.z*3.73-time*1.61)*.034;
     float d=min(length(p.xz-vec2(-1.67,-3.1)),length(p.xz-vec2(3.49,-3.1)));
     p.y+=wave+flow*sin(d*13.-time*6.14)*.19*exp(-d*.6);
     pt=p;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec3 pt;
     void main(){
       vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
       float light=pow(max(0.,dot(n,normalize(vec3(.22,.93,.28)))),19.);
       gl_FragColor=vec4(vec3(.014,.34,.41)+light*vec3(.15,.68,.54),.87);
     }`,
  });
  return mesh(
    basin,
    new T.PlaneGeometry(12.71, 7.99, 102, 68).rotateX(-Math.PI / 2),
    surfaceMat,
    0,
    2,
    0,
    false,
  );
}

function rainfall(uniforms: WaterUniforms): T.LineSegments {
  const random = seed(238);
  const coords = new Float32Array(4469 * 6);
  for (let i = 0; i < coords.length; i += 6) {
    // 每条雨线的端点共用同一个初始位置，避免循环到顶部时两端分离。
    coords[i] = coords[i + 3] = (random() - 0.5) * 68;
    coords[i + 2] = coords[i + 5] = (random() - 0.5) * 42;
    coords[i + 1] = coords[i + 4] = random() * 23;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(coords, 3));
  // 顶点着色器会移动雨线，包围球覆盖整个下落与侧偏范围。
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 6.8, 0), Math.hypot(36.1, 11.8, 21));
  return new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float power;
     void main(){
       vec3 p=position;
       float wrap=mod(p.y-time*12.,23.);
       p.y=wrap-5.+(gl_VertexID % 2 == 1 ? .59 : 0.);
       p.x+=p.y*.11;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       power=smoothstep(-5.,1.,p.y);
     }`,
      fragmentShader:
        'varying float power;uniform float flow;void main(){gl_FragColor=vec4(.48,.83,1.,flow*.64*power);}',
    }),
  );
}

export function detention(ctx: Context): Detention {
  const basin = reservoir(ctx);
  const uniforms: WaterUniforms = { time: { value: 0 }, flow: { value: 0 } };
  const water = waterSurface(basin, uniforms);
  const fill = mesh(
    basin,
    new T.BoxGeometry(12.69, 1, 8.19),
    metal(0x0797a6, 0.25, 0.32, { transparent: true, opacity: 0.78 }),
    0,
    0,
    0,
    false,
  );
  const drops = rainfall(uniforms);
  ctx.scene.add(drops);
  let storage: number | undefined;
  return {
    basin,
    update(s: Frame, m: Metrics): void {
      // 地上街区也可能降雨，雨线可见性独立于地下调蓄池。
      drops.visible = m.intensity > 0 && (s.view === 4 || (s.view === 1 && s.rain > 28));
      if (!basin.visible && !drops.visible) return;
      if (basin.visible && m.storage !== storage) {
        storage = m.storage;
        const depth = 0.06 + 4.48 * storage;
        fill.position.y = 0.21 + 0.5 * depth;
        fill.scale.y = depth;
        water.position.y = depth + 0.21;
      }
      uniforms.time.value = s.t;
      uniforms.flow.value = m.intensity / 100;
    },
  };
}
