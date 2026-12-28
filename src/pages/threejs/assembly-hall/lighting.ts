import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

interface Lighting {
  follow(target: T.Vector3, changed: boolean): void;
  dispose(): void;
}

export function lightWorkshop(scene: T.Scene, renderer: T.WebGLRenderer, compact: boolean): Lighting {
  scene.background = new T.Color(0xbccdd1);
  scene.fog = new T.FogExp2(0xb7c3c2, .024);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .99;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const sun = new T.DirectionalLight(0xffedd2, 2.93);
  const direction = new T.Vector3(-12, 12, -19);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, bottom: -6, top: 6, near: .12, far: 65 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(compact ? 768 : 1536, compact ? 512 : 1024);
  sun.shadow.bias = -.00017;
  sun.shadow.normalBias = .012;
  sun.shadow.radius = 2;
  sun.castShadow = true;
  const bounce = new T.DirectionalLight(0xe0efff, .73);
  bounce.position.set(6, 8, 11);
  scene.add(sun, sun.target, bounce, new T.HemisphereLight(0xd0eaff, 0xa69f8b, .48));
  const factory = new T.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const environment = factory.fromScene(studio, .022);
  studio.dispose();
  factory.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .87;
  // 只为当前工位绘制动态阴影。暂停时旋转镜头无需重建阴影贴图。
  sun.shadow.autoUpdate = false;
  function follow(target: T.Vector3, changed: boolean): void {
    const x = Math.round(target.x / 3) * 3, z = Math.round(target.z / 3) * 3;
    if (!changed && sun.target.position.x === x && sun.target.position.z === z) return;
    sun.target.position.set(x, 0, z);
    sun.position.copy(direction).add(sun.target.position);
    sun.shadow.needsUpdate = true;
  }
  function dispose(): void { scene.environment = null; environment.dispose(); }
  return { follow, dispose };
}
