import * as T from "three";
import { createExplodedView } from "../../../shared/threejs/effects/explodedView.ts";
import { Kit } from "./kit.ts";
import { glassBatch } from "./buildings.ts";
import { levelHeight, towers, type Tower } from "./plan.ts";
import type { SurfaceMaterials } from "./materials.ts";
import { draftingPlane } from "./interior.ts";

export const gap = 3.85;

interface Floor {
  root: T.Group;
  anchor: T.Object3D;
  proxy: T.Mesh;
  rim: T.Mesh;
}

export interface Stack {
  scene: T.Scene;
  floors: Floor[];
  update(progress: number, level: number, delta: number, immediate: boolean): boolean;
}

function slab(tower: Tower, index: number, row: number, materials: SurfaceMaterials): Floor {
  const { w, d, r } = tower;
  const root = new T.Group();
  const kit = new Kit();
  root.name = tower.id + "-" + (row + 1);
  root.position.y = row * levelHeight;
  kit.round(0, .14, 0, w + .8, .32, d + .8, r + .4, 0x7795aa, 0, 9);
  kit.round(0, .33, 0, w - .3, .12, d - .3, r, 0x77929d, 3, 9);
  kit.ring(0, .25, 0, w + 1, d + 1, r + .5, .21, .11, 0x76dbe8, 1);
  kit.ring(0, levelHeight - .09, 0, w + .21, d + .21, r, .31, .16, 0xaec3c8);
  // 分层透视只绘制核心筒、隔断和工位轮廓。进入单层才创建完整家具。
  kit.box(0, 1.63, 0, 7, 2.6, 4, 0x829dab);
  for (const sign of [-1, 1]) {
    kit.box(0, 1.14, sign * 2.4, w - 6, 1.5, .23, 0xb8d7e3);
    for (const side of [-1, 1]) {
      kit.box(side * (w / 2 - 3), 2.05, sign * (d / 2 - 3.5), .53, 4, .53, 0xd5e7ec);
      kit.box(side * w * .24, .74, sign * d * .26, w * .29, .82, 2.4, 0xb0845d);
    }
  }
  kit.mesh(root, materials.solid);
  const batch = glassBatch();
  batch.glass(0, 0, w, d, r, .3, levelHeight - .38, index, row);
  root.add(new T.Mesh(batch.build(), materials.facade));
  const rimKit = new Kit();
  rimKit.ring(0, .12, 0, w + 1.5, d + 1.5, r + .75, .68, .61, 0x59ffef, 1);
  rimKit.ring(0, levelHeight - .09, 0, w + 1, d + 1, r + .5, .63, .23, 0x59ffef, 1);
  const rim = rimKit.mesh(root, materials.solid);
  const proxy = new T.Mesh(new T.BoxGeometry(w, levelHeight, d), new T.MeshBasicMaterial({ visible: false }));
  proxy.position.y = levelHeight / 2;
  const anchor = new T.Object3D();
  anchor.position.set(0, levelHeight / 2, 0);
  root.add(proxy, anchor);
  return { root, anchor, proxy, rim };
}

/** 竖直展开和水平抽出互相独立，快速切层时从当前横向位移平滑过渡。 */
export function createStack(index: number, materials: SurfaceMaterials): Stack {
  const scene = new T.Scene();
  draftingPlane(scene);
  const tower = towers[index];
  const floors = Array.from({ length: tower.n }, (_: unknown, row: number): Floor => slab(tower, index, row, materials));
  const offsets = floors.map(({ root }: Floor, row: number) => {
    scene.add(root);
    return { object: root, offset: new T.Vector3(0, row * gap, 0) };
  });
  const separation = createExplodedView(offsets);
  const slide = floors.map((): number => 0);

  function update(progress: number, level: number, delta: number, immediate: boolean): boolean {
    separation.setProgress(progress);
    let moving = false;
    floors.forEach(({ root, rim }: Floor, row: number): void => {
      const active = row + 1 === level;
      const target = active ? 1 : 0;
      const amount = immediate ? target : T.MathUtils.damp(slide[row], target, 10, delta);
      slide[row] = Math.abs(target - amount) < .001 ? target : amount;
      if (slide[row] !== target) moving = true;
      const extension = progress * slide[row];
      root.position.x = extension ? -extension * 16 : 0;
      root.position.z = extension * 9;
      rim.visible = active;
    });
    return moving;
  }
  return { scene, floors, update };
}
