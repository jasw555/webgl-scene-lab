/* SPDX-License-Identifier: MIT */
import { T, mesh, uniforms, lightField, spine, join } from './objects.js';
export * from './objects.js';
export const { cos, sin, sqrt, PI } = Math;
export const color = (c) => new T.Color(c);
export const generate = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const samples = (n, fn) => generate(n + 1, (i) => fn(i / n, i));
export function shade(u, vertexShader, fragmentShader, extra = {}) {
  return new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...extra });
}
export const pass = `varying vec2 st;varying vec3 normalEye,worldPoint,pos;
void main(){st=uv;normalEye=normalize(normalMatrix*normal);pos=position;
 worldPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);}`;
export const coords = `varying vec2 st;varying vec3 normalEye,worldPoint,pos;\n`;
export const lightBlend = { blending: T.AdditiveBlending, transparent: true, depthWrite: false };
export const veil = { side: T.DoubleSide, transparent: true, depthWrite: false };
export function source(scene, col, strength, point) {
  const light = new T.DirectionalLight(col, strength);
  light.position.set(...point);
  scene.add(light);
  return light;
}
export function studio(
  ctx,
  {
    sky = 0xbbdeff,
    ground = 0x7b687b,
    power = 1,
    key = 0xffead5,
    rim = 0x89d8ff,
    intensity = 2.35,
    edge = 3,
    env = 0.72,
  } = {},
) {
  const { scene } = ctx;
  lightField(scene, true);
  scene.environmentIntensity = env;
  const fill = new T.HemisphereLight(sky, ground, power);
  scene.add(fill);
  const main = source(scene, key, intensity, [-3, 7, 5]),
    back = source(scene, rim, edge, [4, 4, -6]);
  return { fill, main, back };
}
export function attr(g, name, array, count = 1) {
  g.setAttribute(name, new T.Float32BufferAttribute(array, count));
  return g;
}
export function cloud(parent, material, positions, extras = {}) {
  const geo = attr(new T.BufferGeometry(), 'position', positions, 3);
  for (const [id, [arr, n]] of Object.entries(extras)) attr(geo, id, arr, n);
  const pts = new T.Points(geo, material);
  parent.add(pts);
  pts.frustumCulled = false;
  return pts;
}
export function currents(
  parent,
  paths,
  {
    tint = 0x49f3ff,
    radius = 0.025,
    speed = 0.36,
    alpha = 1,
    width = 3,
    segments = 32,
    sides = 5,
    glow = 3,
    base = 0.14,
    reverse = false,
    phase = 0.173,
  } = {},
) {
  const u = uniforms({
    tint: color(tint),
    moment: 0,
    speed: reverse ? -speed : speed,
    alpha,
    width,
    glow,
    base,
  });
  const geom = join(
    paths.map((points, index) => {
      const tube = spine(points, segments, sides, radius);
      return attr(
        tube,
        'seed',
        new Float32Array(tube.attributes.position.count).fill(index * phase),
        1,
      );
    }),
  );
  const m = shade(
    u,
    `attribute float seed;varying vec2 path;void main(){path=vec2(uv.y,seed);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `varying vec2 path;uniform vec3 tint;uniform float moment,speed,alpha,width,base,glow;
 void main(){float k=fract(sign(speed)*(path.x*width+path.y)-moment*abs(speed));float l=pow(k,7.);
 gl_FragColor=vec4(tint*(l*glow+base)+vec3(l*l)*.28,alpha);}`,
    lightBlend,
  );
  const obj = mesh(parent, geom, m, 0, 0, 0, false);
  obj.renderOrder = 4;
  return {
    obj,
    u,
    tick(t) {
      u.moment.value = t;
    },
  };
}
export function orbit(list, s, { speed = 0.145, yaw = 0.055, pitch = 0.014, zoom = 0.02 } = {}) {
  const p = list[s.view].slice(),
    w = s.t * speed;
  p[3] += yaw * sin(w);
  p[4] += pitch * sin(w * 0.8);
  p[5] *= 1 + zoom * (cos(w * 0.65) - 1);
  return p;
}
export function shadowBlob(parent, x, y, z, rx, rz, strength = 0.45, col = 0x04060a) {
  const sm = shade(
    uniforms({ ink: color(col), strength }),
    pass,
    coords +
      `uniform vec3 ink;uniform float strength;
 void main(){vec2 a=st*2.-1.;float d=dot(a,a);gl_FragColor=vec4(ink,strength*max(0.,exp(-d*4.)-.0183));}`,
    veil,
  );
  const o = mesh(parent, new T.PlaneGeometry(rx * 2, rz * 2), sm, x, y, z, false);
  o.rotation.x = -Math.PI / 2;
  return o;
}
