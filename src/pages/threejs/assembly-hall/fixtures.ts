import * as T from "three";
import { Fabric, mount, mesh, sign } from "../../../shared/threejs/effects/fabric.ts";
import { feedCenter, feedYaw, grip } from "./cycle.ts";

export function feeder(scene: T.Scene, fabric: Fabric, door: T.Group): T.Group {
  const rack = mount(scene, feedCenter.x, feedCenter.y, feedCenter.z);
  rack.rotation.y = feedYaw;
  const b = fabric.batch(rack);
  b.box(0, -1.37, -.65, 1.62, .18, 1.58, 0x324343);
  for (const x of [-.67, .67]) {
    b.box(x, -.87, -.65, .09, .89, 1.42, 0x415252);
    b.box(x, -.43, -.65, .11, .066, 1.44, 0xffb42e);
    b.box(x, -.07, -1.28, .08, 1.46, .08, 0x3d5051);
    for (let i = 0; i < 12; i++) b.disc(x, -.37, -i * .115, .043, .15, 0x99a4a4, 12, 0, 0, Math.PI / 2);
  }
  for (const x of [-.38, .38]) b.box(x, -.385, -.644, .18, .155, 1.38, 0x2a3436);
  b.box(0, .78, -1.28, 1.44, .22, .073, 0x263737);
  if (typeof document !== "undefined") sign(rack, "D01   /   LH   DOOR", 1.17, .116, [0, .78, -1.24]);
  b.flush();
  const spare = door.clone();
  spare.position.copy(grip).negate();
  rack.add(spare);
  return spare;
}

export function rails(scene: T.Scene, fabric: Fabric): void {
  const b = fabric.batch(scene);
  for (const side of [-1, 1]) {
    const z = 8.8 + side * 2.35;
    b.box(0, .124, z, 6.9, .25, .94, 0x425358);
    for (const d of [-1, 1]) {
      b.box(0, .295, z + d * .32, 7.13, .09, .097, 0xa5b9be);
      for (let i = -12; i <= 12; i++) b.box(.26 * i, .186, z + d * .478, .124, .086, .02, 0xe8b537);
    }
    b.box(0, .015, 8.8 + side * 3.78, 7.6, .018, .057, 0xf4c147);
  }
  b.flush();
}

// 留在地面上的接触阴影不随车身举升或机械臂摆动。
export function contactPatch(): (parent: T.Group, w: number, d: number) => void {
  const shape = new T.PlaneGeometry();
  const shadow = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 q;void main(){vec2 k=q*q;gl_FragColor=vec4(.04,.06,.075,.58*(1.-smoothstep(.02,1.,dot(k,k))));}",
  });
  return (parent: T.Group, w: number, d: number): void => {
    const pad = mesh(parent, shape, shadow, 0, .011, 0, false);
    pad.scale.set(w, d, 1);
    pad.rotation.x = -Math.PI / 2;
  };
}

export function doorPivot(door: T.Group, at: T.Vector3, yaw: number, x: number): void {
  door.position.copy(at);
  door.position.x -= x;
  door.rotation.set(0, yaw, 0);
}
