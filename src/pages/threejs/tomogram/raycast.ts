/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { createVolume, cubeSize, fieldMM, size } from "./volume.ts";
import { scanDepth, sectionNormal } from "./slice.ts";

// 相机位于体外或体内时都用解析交点，正交或斜切的单层图像只采样一次。
const fragmentShader = `
  precision highp sampler3D;
  varying vec3 world;
  uniform sampler3D scan;
  uniform vec3 normalCut;
  uniform float cut, gain;
  uniform int mode;
  const vec3 origin = vec3(0.5 + 0.5 / RESOLUTION);
  float readAt(vec3 p) { return texture(scan,p).r; }

  vec3 lighting(vec3 p) {
    vec2 e = vec2(1.15 / RESOLUTION, 0.);
    vec3 grad = vec3(
      readAt(p-e.xyy)-readAt(p+e.xyy),
      readAt(p-e.yxy)-readAt(p+e.yxy),
      readAt(p-e.yyx)-readAt(p+e.yyx)
    );
    float diff = max(0., dot(normalize(grad+.0001), normalize(vec3(.2,.93,.64))));
    return vec3(.18,.55,.84)*(.19+diff*.67)+.12*diff;
  }

  vec4 section(vec3 pos) {
    float v = readAt(pos);
    vec3 gray = vec3(.74,.89,1.) * v * (.75 + gain);
    if(v > .87) return vec4(3.5,.58,.08,1.);
    if(v > .12) return vec4(gray,1.);
    float edge = max(abs(pos.x-.5),max(abs(pos.y-.5),abs(pos.z-.5)));
    return edge > .497 ? vec4(.17,.83,1.,.85) : vec4(.012,.039,.056,.66);
  }

  void main() {
    vec3 dir = normalize(world-cameraPosition);
    vec3 eye = cameraPosition / SIDE + .5;
    vec3 inv = 1. / (dir + vec3(1.e-7));
    vec3 start = (vec3(0.)-eye)*inv, stop = (vec3(1.)-eye)*inv;
    vec3 nearT = min(start,stop), farT = max(start,stop);
    float low = max(0.,max(nearT.x,max(nearT.y,nearT.z)));
    float high = min(farT.x,min(farT.y,farT.z));
    float denom = dot(dir,normalCut);
    float offset = cut - dot(eye-origin,normalCut);
    if(mode >= 3) {
      if(abs(denom)<1.e-6) discard;
      float along = offset / denom;
      if(along<low || along>high) discard;
      gl_FragColor = section(eye+dir*along);
      return;
    }
    if(mode == 2) {
      if(denom < -1.e-6) low = max(low,offset/denom);
      else if(denom > 1.e-6) high = min(high,offset/denom);
      else if(offset < 0.) discard;
    }

    vec3 acc = vec3(0.);
    float opacity = 0.;
    const float stride = 1.07 / RESOLUTION;
    for(int i=0; i<210; i++) {
      float t = low+stride*float(i);
      if(t > high) break;
      vec3 p = eye+t*dir;
      float v = readAt(p);
      if(v < .12) continue;
      vec3 color = vec3(.16,.56,.96);
      float a = gain*.036*v;
      if(mode != 0) {
        bool cap = mode == 2 && abs(dot(p-origin,normalCut)-cut) < stride;
        color = cap ? vec3(.55,.79,.92) : lighting(p);
        a = smoothstep(.1,.53,v)*(.3+gain*.68);
      }
      if(v > .87) { color = vec3(4.,.64,.075); a = .68; }
      acc += color*a*(1.-opacity);
      opacity += a*(1.-opacity);
      if(opacity > .982) break;
    }
    if(opacity < .005) discard;
    gl_FragColor = vec4(acc/max(.01,opacity),opacity);
  }
`;

export interface Tomogram {
  update(values: Record<string, number>, time: number): void;
  intersects(point: T.Vector3, radius: number): boolean;
  dispose(): void;
}

export function createTomogram(scene: T.Scene): Tomogram {
  const texture = new T.Data3DTexture(createVolume(), size, size, size);
  texture.format = T.RedFormat;
  texture.type = T.UnsignedByteType;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  const uniforms = {
    scan: { value: texture }, normalCut: { value: new T.Vector3() },
    cut: { value: 0 }, mode: { value: 0 }, gain: { value: .34 },
  };
  const material = new T.ShaderMaterial({
    defines: { RESOLUTION: size.toFixed(1), SIDE: cubeSize.toFixed(1) },
    uniforms, side: T.BackSide, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader,
  });
  const box = new T.BoxGeometry(cubeSize, cubeSize, cubeSize);
  const bounds = new T.LineSegments(new T.EdgesGeometry(box),
    new T.LineBasicMaterial({ color: 0x72c8ff, transparent: true, opacity: .23, depthWrite: false }));
  scene.add(new T.Mesh(box, material), bounds);
  return {
    update(values: Record<string, number>, time: number): void {
      uniforms.normalCut.value.set(...sectionNormal(values.az, values.tilt));
      uniforms.mode.value = values.mode;
      uniforms.cut.value = (values.mode === 4 ? scanDepth(time) : values.depth) / fieldMM;
      uniforms.gain.value = values.density / 100;
    },
    intersects(point: T.Vector3, radius: number): boolean {
      // 与着色器共用截面和体素原点，剖掉的缺陷不能继续被射线拾取。
      const mode = uniforms.mode.value;
      if (mode < 2) return true;
      const n = uniforms.normalCut.value;
      const delta = point.dot(n) / cubeSize - (n.x+n.y+n.z) * .5 / size - uniforms.cut.value;
      return (mode === 2 ? delta : Math.abs(delta)) <= radius / cubeSize;
    },
    dispose(): void { texture.dispose(); },
  };
}
