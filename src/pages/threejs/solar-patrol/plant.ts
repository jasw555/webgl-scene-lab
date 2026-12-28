/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { treeAtlas } from '@/shared/threejs/effects/treeAtlas';
import { inspectionOptics } from './optics';
import { aircraftMirror } from './reflection';
import { createDrone } from './drone';
import { buildField } from './field';
import { plantMargins } from './landscape';
import { createUniforms } from './uniforms';
import { scanner } from './scanner';
import { SENSOR_DROP, packets, ROW_GAP, ROWS, type Flight, duration, flightAt, PANEL_Y } from './mission.ts';
import { SCAN_PERIOD } from './scan.ts';

const assets = import.meta.env.BASE_URL + 'textures/solar-patrol/';

export interface Plant {
  scene: T.Scene;
  drone: T.Group;
  update(time: number, pose: Flight, active: boolean, thermal: boolean, overview: boolean): void;
  render(camera: T.PerspectiveCamera, width: number, height: number, follow: boolean): void;
  dispose(): void;
}

export function createPlant(renderer: T.WebGLRenderer, invalidate: () => void): Plant {
  const compact = matchMedia('(max-width: 700px)').matches;
  const optics =
    compact || !renderer.extensions.has('EXT_color_buffer_float')
      ? null
      : inspectionOptics(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  const scene = new T.Scene();
  scene.background = new T.Color(0x9aabae);
  scene.fog = new T.FogExp2(0xa5b5bc, 0.0055);
  // 航线按巡检时间等距采样，仅俯瞰时叠加在巡检区上方。
  const positions = Array.from({ length: 601 }, (_: unknown, i: number): T.Vector3 => {
    const p = flightAt(duration * i / 600);
    return new T.Vector3(p.x, PANEL_Y + .45, p.z);
  });
  const route = new T.Line(new T.BufferGeometry().setFromPoints(positions),
    new T.LineDashedMaterial({ color: 0xe4ff92, dashSize: .4, gapSize: .29, transparent: true, opacity: .86 }));
  route.computeLineDistances();
  scene.add(route);
  const uniforms = createUniforms();
  const beam = scanner(uniforms),
    { drone, rotate } = createDrone();
  scene.add(drone, beam);
  drone.traverse((part: T.Object3D): void => part.layers.enable(1));
  const mirror = aircraftMirror(renderer, scene, uniforms, compact);
  const sun = new T.DirectionalLight(0xffebd7, 2.24);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 14,
    bottom: -14,
    near: 1,
    far: 95,
  });
  sun.shadow.normalBias = 0.007;
  sun.shadow.radius = 3.1;
  sun.shadow.bias = -0.000085;
  scene.add(sun, sun.target);
  scene.add(new T.HemisphereLight(0xc5dbef, 0x927f68, 0.27));
  const lamp = new T.PointLight(0xc8e8ff, 1.6, 12);
  scene.add(lamp);
  let disposed = false;
  let probe: T.WebGLCubeRenderTarget | undefined;
  let skyTexture: T.DataTexture | undefined;
  let mapsReady = false;
  const redraw = (): void => { if (!disposed) invalidate(); };
  for (const obj of scene.children) if (obj instanceof T.Light) obj.layers.enable(1);
  const loader = new T.TextureLoader(new T.LoadingManager((): void => { mapsReady = true; redraw(); }));
  const maps = ['solar-gravel-diff.webp', 'solar-gravel-normal.webp']
    .map((file: string): T.Texture => loader.load(assets + file, redraw));
  buildField(scene, uniforms, maps);
  plantMargins(scene, treeAtlas());
  const skyRotation = new T.Euler(0, 3.7, 0);
  const sunlight = new T.Vector3(0.54242, 0.74301, 0.39206).applyEuler(skyRotation).normalize();
  const shadowRight = new T.Vector3(sunlight.z, 0, -sunlight.x).normalize();
  const shadowUp = new T.Vector3().crossVectors(sunlight, shadowRight);

  new HDRLoader()
    .loadAsync(assets + 'solar-clouds.hdr')
    .then((sky: T.DataTexture): void => {
      if (disposed) {
        sky.dispose();
        return;
      }
      // 压低环境中的太阳亮度，避免与直射光重复计入。
      const pixels = sky.image.data,
        threshold = T.DataUtils.toHalfFloat(9);
      if (pixels instanceof Uint16Array) for (let i = 0; i < pixels.length; i += 4) {
        const high = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
        if (high <= threshold) continue;
        const scale = 9 / T.DataUtils.fromHalfFloat(high);
        for (let c = 0; c < 3; c++)
          pixels[i + c] = T.DataUtils.toHalfFloat(T.DataUtils.fromHalfFloat(pixels[i + c]) * scale);
      }
      sky.needsUpdate = true;
      sky.mapping = T.EquirectangularReflectionMapping;
      skyTexture = sky;
      scene.background = sky;
      scene.environment = sky;
      scene.backgroundRotation.copy(skyRotation);
      scene.environmentRotation.copy(skyRotation);
      scene.environmentIntensity = 0.78;
      scene.backgroundIntensity = 0.91;

      redraw();
    })
    .catch(redraw);
  function update(time: number, pose: Flight, active: boolean, thermal: boolean, overview: boolean): void {
    route.visible = overview;
    uniforms.thermal.value = Number(thermal);
    uniforms.missionTime.value = time;
    uniforms.scanActive.value = Number(active);
    drone.position.set(pose.x, pose.y, pose.z);
    drone.rotation.set(
      0.065 + 0.016 * Math.sin(time * 0.91),
      pose.yaw,
      0.027 * Math.sin(time * 0.64),
      'YXZ',
    );
    rotate(time);
    uniforms.sensor.value.copy(drone.position);
    uniforms.sensor.value.y -= SENSOR_DROP;
    beam.position.copy(uniforms.sensor.value);
    beam.visible = active;
    const latest = Math.min(packets.length - 1, Math.floor(time / SCAN_PERIOD));
    uniforms.latestPacket.value = latest;
    lamp.position.copy(beam.position);
    lamp.intensity = active ? 1.6 : 0;
    const extent = overview ? 28 : 15;
    const shadowCamera = sun.shadow.camera;
    if (shadowCamera.right !== extent || shadowCamera.top !== extent) {
      Object.assign(shadowCamera, { left: -extent, right: extent, bottom: -extent, top: extent });
      shadowCamera.updateProjectionMatrix();
    }
    const centre = sun.target.position;
    centre.set(overview ? 0 : pose.x, 0, overview ? (-ROW_GAP * (ROWS - 1)) / 2 : pose.z);
    // 将光源吸附到阴影纹素，减小细支架在跟拍时的闪烁。
    const texel = (2 * extent) / sun.shadow.mapSize.x;
    for (const axis of [shadowRight, shadowUp]) {
      const coordinate = centre.dot(axis);
      centre.addScaledVector(axis, Math.round(coordinate / texel) * texel - coordinate);
    }
    sun.position.copy(sun.target.position).addScaledVector(sunlight, 58);
    // 只采集一次固定环境，生成玻璃与机身材质的局部反射。
    if (skyTexture && mapsReady && !probe) {
      const type = renderer.extensions.has('EXT_color_buffer_float')
        ? T.HalfFloatType
        : T.UnsignedByteType;
      probe = new T.WebGLCubeRenderTarget(compact ? 128 : 256, { type });
      const capture = new T.CubeCamera(0.15, 220, probe);
      capture.position.set(0, 2.5, -ROW_GAP * 2.5);
      const moving = [drone, beam, route],
        visibility = moving.map((obj: T.Object3D): boolean => obj.visible);
      moving.forEach((obj: T.Object3D): void => { obj.visible = false; });
      uniforms.scanActive.value = 0;
      uniforms.missionTime.value = -10;
      lamp.intensity = 0;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      capture.update(renderer, scene);
      renderer.shadowMap.autoUpdate = true;
      moving.forEach((obj: T.Object3D, i: number): void => { obj.visible = visibility[i]; });
      uniforms.scanActive.value = Number(active);
      uniforms.missionTime.value = time;
      lamp.intensity = active ? 1.6 : 0;
      scene.environment = probe.texture;
      scene.environmentRotation.set(0, 0, 0);
      scene.environmentIntensity = 1.06;
    }
  }

  function render(camera: T.PerspectiveCamera, width: number, height: number, follow: boolean): void {
    mirror.draw(camera, drone, width, height);
    if (optics) optics.draw(scene, camera, camera.position.distanceTo(drone.position) + 0.5, follow);
    else renderer.render(scene, camera);
  }

  function dispose(): void {
    disposed = true;
    const geometry = new Set<T.BufferGeometry>();
    const materials = new Set<T.Material>();
    const textures = new Set(maps);
    scene.traverse((obj: T.Object3D): void => {
      if (!(obj instanceof T.Mesh || obj instanceof T.Line)) return;
      geometry.add(obj.geometry);
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(m);
      if (obj instanceof T.InstancedMesh) obj.dispose();
    });
    for (const mat of materials) {
      for (const value of Object.values(mat)) if (value instanceof T.Texture) textures.add(value);
      mat.dispose();
    }
    for (const geo of geometry) geo.dispose();
    if (skyTexture) textures.add(skyTexture);
    textures.add(uniforms.packetTable.value);
    for (const texture of textures) texture.dispose();
    probe?.dispose();
    optics?.dispose();
    mirror.dispose();
    sun.shadow.dispose();
  }
  return { scene, drone, update, render, dispose };
}
