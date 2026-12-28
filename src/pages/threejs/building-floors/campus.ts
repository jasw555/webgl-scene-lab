import * as T from "three";
import { Kit, glowPoints, type Lights } from "./kit";
import { buildings } from "./buildings";
import { surfaceMaterials, skybox, type SurfaceMaterials } from "./materials";
import { skyline, treeAtlas } from "./environment";
import { landscape } from "./gardens";
import { streets, mobility } from "./mobility";
import { campusUniforms, type CampusUniforms } from "./uniforms";
import { towers, levelHeight } from "./plan";

export interface Campus {
  scene: T.Scene;
  uniforms: CampusUniforms;
  materials: SurfaceMaterials;
  anchors: T.Object3D[];
  meshes: T.Mesh[];
  move(time: number): void;
  dispose(): void;
}

/** 楼层与室内临时复用园区的实体和玻璃着色器，切层时只能释放各自独占的资源。 */
export function disposeScene(scene: T.Scene, shared?: SurfaceMaterials): void {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  scene.traverse((node: T.Object3D): void => {
    if (node instanceof T.InstancedMesh) node.dispose();
    if (!(node instanceof T.Mesh || node instanceof T.Points)) return;
    geometries.add(node.geometry);
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      if (mat !== shared?.solid && mat !== shared?.facade) materials.add(mat);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    if (material instanceof T.MeshBasicMaterial) material.map?.dispose();
    material.dispose();
  }
  scene.clear();
}

export function createCampus(): Campus {
  const scene = new T.Scene();
  const uniforms = campusUniforms(skyline(), treeAtlas());
  const materials = surfaceMaterials(uniforms.city.value, uniforms);
  const lights: Lights = [];
  const kit = new Kit();
  skybox(scene, uniforms);
  const models = buildings(scene, materials, lights);
  streets(kit, materials, lights, models.nameplate);
  landscape(scene, kit, materials, lights, uniforms);
  kit.mesh(scene, materials.solid);
  const move = mobility(scene, materials, uniforms);
  glowPoints(scene, lights, uniforms);
  materials.bake();

  const anchors = models.anchors.map((coords: [number, number, number]): T.Object3D => {
    const anchor = new T.Object3D();
    anchor.position.set(...coords);
    scene.add(anchor);
    return anchor;
  });
  const proxy = new T.MeshBasicMaterial({ visible: false });
  const meshes = towers.map(({ x, z, w, d, n }): T.Mesh => {
    const h = n * levelHeight + 4;
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), proxy);
    mesh.position.set(x, h / 2, z);
    scene.add(mesh);
    return mesh;
  });
  function dispose(): void {
    disposeScene(scene);
    uniforms.city.value.dispose();
    uniforms.trees.value.dispose();
    uniforms.contact.value?.dispose();
  }
  return { scene, uniforms, materials, anchors, meshes, move, dispose };
}
