/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Light = [number, number, number, number, number];
type Finish = T.Material | number | [T.Material, number];

export function V(point: readonly number[]): T.Vector3 {
  return new T.Vector3().fromArray(point);
}

export function mount(parent: T.Object3D, x: number = 0, y: number = 0, z: number = 0): T.Group {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

export function mesh<G extends T.BufferGeometry, M extends T.Material>(
  parent: T.Object3D, geometry: G, material: M,
  x: number = 0, y: number = 0, z: number = 0, cast: boolean = true,
): T.Mesh<G, M> {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  obj.castShadow = cast;
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}

export function metal(
  color: T.ColorRepresentation, metalness: number = 0.32, roughness: number = 0.51,
  extra: T.MeshStandardMaterialParameters = {},
): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
}

export function lit(color: T.ColorRepresentation, power: number = 1): T.MeshBasicMaterial {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
}

export function canvasMap(
  width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, srgb: boolean = true,
): T.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法绘制设备贴图');
  draw(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function tiled(tex: T.Texture, x: number = 1, y: number = 1): T.Texture {
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(x, y);
  return tex;
}

export function sign(
  parent: T.Object3D, text: string, w: number, h: number, pos: readonly number[],
  rotY: number = 0, color: string = '#fff', pitch: number = 0, flat: boolean = false,
): T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial | T.MeshStandardMaterial> {
  const canvas = document.createElement('canvas');
  canvas.height = 128;
  canvas.width = Math.max(canvas.height, Math.min(2048, Math.round((canvas.height * w) / h)));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法绘制设备铭牌');
  ctx.fillStyle = color;
  ctx.font = 'bold 100px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const width = ctx.measureText(text).width + 8;
  ctx.scale(canvas.width / width, 1.2);
  ctx.fillText(text, width / 2, canvas.height / 2.26);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = flat ? new T.MeshBasicMaterial({ map }) : metal(0xffffff, 0.08, 0.68, { map });
  mat.side = T.DoubleSide;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const obj = mesh(parent, new T.PlaneGeometry(w, h), mat, pos[0], pos[1], pos[2], false);
  obj.rotation.set(pitch, rotY, 0, 'YXZ');
  return obj;
}

interface Instances {
  geometry: T.BufferGeometry;
  material: T.Material;
  matrices: T.Matrix4[];
  colors: (number | null)[];
}

/** 同一场景的各组模型复用基础几何和默认材质。 */
export class Fabric {
  private readonly stock = new Map<string, T.BufferGeometry>();
  readonly paint = metal(0xffffff, 0.19, 0.58);

  stockShape(key: string, create: () => T.BufferGeometry): T.BufferGeometry {
    const cached = this.stock.get(key);
    if (cached) return cached;
    const geometry = create();
    this.stock.set(key, geometry);
    return geometry;
  }

  batch(parent: T.Object3D, shadows: boolean = true): Batch {
    return new Batch(this, parent, shadows);
  }
}

const up = new T.Vector3(0, 1, 0);

class Batch {
  private readonly fabric: Fabric;
  private readonly parent: T.Object3D;
  private readonly shadows: boolean;
  private readonly groups = new Map<string, Instances>();
  private readonly transform = new T.Object3D();

  constructor(fabric: Fabric, parent: T.Object3D, shadows: boolean) {
    this.fabric = fabric;
    this.parent = parent;
    this.shadows = shadows;
  }

  private cylinder(steps: number): T.BufferGeometry {
    return this.fabric.stockShape('pipe' + steps, (): T.CylinderGeometry => new T.CylinderGeometry(1, 1, 1, steps));
  }

  private place(geometry: T.BufferGeometry, finish: Finish): void {
    const material = Array.isArray(finish) ? finish[0] : typeof finish === 'number' ? this.fabric.paint : finish;
    const key = geometry.uuid + material.uuid;
    let group = this.groups.get(key);
    if (!group) {
      group = { geometry, material, matrices: [], colors: [] };
      this.groups.set(key, group);
    }
    this.transform.updateMatrix();
    group.matrices.push(this.transform.matrix.clone());
    group.colors.push(Array.isArray(finish) ? finish[1] : typeof finish === 'number' ? finish : null);
  }

  /** 将自定义几何与常规零件按同一套材质、实例变换合批。 */
  custom(
    geometry: T.BufferGeometry, x: number, y: number, z: number,
    w: number, h: number, d: number, finish: Finish, rx: number = 0, ry: number = 0, rz: number = 0,
  ): void {
    this.transform.position.set(x, y, z);
    this.transform.rotation.set(rx, ry, rz, 'YXZ');
    this.transform.scale.set(w, h, d);
    this.place(geometry, finish);
  }

  box(
    x: number, y: number, z: number, w: number, h: number, d: number, finish: Finish,
    rx: number = 0, ry: number = 0, rz: number = 0,
  ): void {
    const cube = this.fabric.stockShape('cube', (): T.BoxGeometry => new T.BoxGeometry());
    this.custom(cube, x, y, z, w, h, d, finish, rx, ry, rz);
  }

  beam(a: readonly number[], b: readonly number[], w: number, finish: Finish, d: number = w): void {
    const cube = this.fabric.stockShape('cube', (): T.BoxGeometry => new T.BoxGeometry());
    this.link(a, b, w, d, cube, finish);
  }

  pipe(a: readonly number[], b: readonly number[], r: number, finish: Finish, steps: number = 10): void {
    this.link(a, b, r, r, this.cylinder(steps), finish);
  }

  private link(a: readonly number[], b: readonly number[], w: number, d: number,
    geometry: T.BufferGeometry, finish: Finish): void {
    const start = V(a);
    const delta = V(b).sub(start);
    const h = delta.length();
    if (h < 0.000001) return;
    this.transform.position.copy(start).addScaledVector(delta, 0.5);
    this.transform.quaternion.setFromUnitVectors(up, delta.normalize());
    this.transform.scale.set(w, h, d);
    this.place(geometry, finish);
  }

  disc(
    x: number, y: number, z: number, r: number, h: number, finish: Finish,
    n: number = 16, rx: number = 0, ry: number = 0, rz: number = 0,
  ): void {
    this.custom(this.cylinder(n), x, y, z, r, h, r, finish, rx, ry, rz);
  }

  ball(
    x: number, y: number, z: number, w: number, h: number, d: number, finish: Finish,
    n: number = 16, rx: number = 0, ry: number = 0, rz: number = 0,
  ): void {
    const sphere = this.fabric.stockShape(
      'ball' + n, (): T.SphereGeometry => new T.SphereGeometry(1, n, Math.max(5, Math.round(n / 2))),
    );
    this.custom(sphere, x, y, z, w, h, d, finish, rx, ry, rz);
  }

  round(
    x: number, y: number, z: number, w: number, h: number, d: number, r: number, finish: Finish,
    rx: number = 0, ry: number = 0, rz: number = 0, steps: number = 1,
  ): void {
    const geometry = this.fabric.stockShape(
      ['r', w, h, d, r, steps].join('/'), (): RoundedBoxGeometry => new RoundedBoxGeometry(w, h, d, steps, r),
    );
    this.custom(geometry, x, y, z, 1, 1, 1, finish, rx, ry, rz);
  }

  hoop(
    x: number, y: number, z: number, r: number, t: number, finish: Finish,
    rx: number = 0, ry: number = 0, rz: number = 0, n: number = 36,
  ): void {
    const geometry = this.fabric.stockShape(
      ['t', r, t, n].join('/'), (): T.TorusGeometry => new T.TorusGeometry(r, t, 6, n),
    );
    this.custom(geometry, x, y, z, 1, 1, 1, finish, rx, ry, rz);
  }

  flush(): T.InstancedMesh[] {
    const parts: T.InstancedMesh[] = [];
    const color = new T.Color();
    for (const { geometry, material, matrices, colors } of this.groups.values()) {
      const part = new T.InstancedMesh(geometry, material, matrices.length);
      const tinted = colors.some((value: number | null): boolean => value !== null);
      for (let i = 0; i < matrices.length; i++) {
        part.setMatrixAt(i, matrices[i]);
        if (tinted) part.setColorAt(i, color.set(colors[i] ?? 0xffffff));
      }
      part.castShadow = this.shadows;
      part.receiveShadow = true;
      part.computeBoundingSphere();
      this.parent.add(part);
      parts.push(part);
    }
    this.groups.clear();
    return parts;
  }
}

export function glints(
  parent: T.Object3D, lights: readonly Light[], pixels: { value: number }, power: number = 1,
): T.Points<T.BufferGeometry, T.ShaderMaterial> {
  const g = new T.BufferGeometry();
  const color = new T.Color();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lights.flatMap((p: Light): number[] => p.slice(0, 3)),
      3,
    ),
  );
  g.setAttribute(
    'lamp',
    new T.Float32BufferAttribute(
      lights.flatMap((p: Light): number[] => [...color.set(p[4]).toArray(), p[3]]),
      4,
    ),
  );
  const mat = new T.ShaderMaterial({
    uniforms: { pixels, power: { value: power } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 lamp; varying vec3 light;
    uniform float pixels,power;
    void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    float size=pixels*lamp.w*projectionMatrix[1][1]*.5/max(.05,-v.z);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(size,2.,180.);
    light=lamp.rgb*power*clamp(size*.4,.22,1.)*step(.0001,lamp.w);
    }`,
    fragmentShader: `varying vec3 light;
    void main(){
       vec2 d=gl_PointCoord*2.-1.;
       float r=dot(d,d);
       gl_FragColor=vec4(light*(4.6*exp(-r*385.)+1.2*exp(-r*47.)+.22*exp(-r*5.)),1.);
    }`,
  });
  const obj = new T.Points(g, mat);
  obj.renderOrder = 6;
  parent.add(obj);
  return obj;
}

interface MovingPart {
  part: T.InstancedMesh;
  anchor: T.Object3D;
}

interface MovingBatch {
  batch: T.InstancedMesh;
  placements: { pose: T.Matrix4; local: T.Matrix4 }[];
}

/** 合并车辆的相同部件。车辆变换后调用返回函数，只更新实例矩阵。 */
export function batchMotion(root: T.Object3D, parts: T.Object3D[], travel: number): () => void {
  const groups = new Map<string, MovingPart[]>();
  for (const part of parts) {
    if (!(part instanceof T.InstancedMesh) || !part.parent || Array.isArray(part.material)) continue;
    const key = [
      part.geometry.uuid, part.material.uuid, part.castShadow, part.receiveShadow, !!part.instanceColor,
    ].join('/');
    const group = groups.get(key) ?? [];
    group.push({ part, anchor: part.parent });
    groups.set(key, group);
  }
  const transforms = new Map<T.Object3D, T.Matrix4>();
  const batches: MovingBatch[] = [];
  const inverse = new T.Matrix4();
  const scratch = new T.Matrix4();
  const color = new T.Color();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const first = group[0].part;
    const count = group.reduce((n: number, item: MovingPart): number => n + item.part.count, 0);
    const batch = new T.InstancedMesh(first.geometry, first.material, count);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const placements: MovingBatch['placements'] = [];
    for (const { part, anchor } of group) {
      let pose = transforms.get(anchor);
      if (!pose) {
        pose = new T.Matrix4();
        transforms.set(anchor, pose);
      }
      part.updateMatrix();
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, scratch);
        if (part.instanceColor) {
          part.getColorAt(i, color);
          batch.setColorAt(placements.length, color);
        }
        placements.push({ pose, local: new T.Matrix4().multiplyMatrices(part.matrix, scratch) });
      }
      // 仅释放旧实例缓冲。几何和材质仍由新批次共享。
      part.removeFromParent();
      part.dispose();
    }
    root.add(batch);
    batches.push({ batch, placements });
  }

  function sync(): void {
    root.updateWorldMatrix(true, false);
    inverse.copy(root.matrixWorld).invert();
    for (const [node, matrix] of transforms) {
      node.updateWorldMatrix(true, false);
      matrix.multiplyMatrices(inverse, node.matrixWorld);
    }
    for (const { batch, placements } of batches) {
      for (let i = 0; i < placements.length; i++) {
        const { pose, local } = placements[i];
        batch.setMatrixAt(i, scratch.multiplyMatrices(pose, local));
      }
      batch.instanceMatrix.needsUpdate = true;
    }
  }

  sync();
  // 包围球覆盖完整行程，避免移动中的车辆在视锥边缘被提前剔除。
  for (const { batch } of batches) {
    batch.computeBoundingSphere();
    if (batch.boundingSphere) batch.boundingSphere.radius += travel;
  }
  return sync;
}
