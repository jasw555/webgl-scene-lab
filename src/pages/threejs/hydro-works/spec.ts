/* SPDX-License-Identifier: MIT */
import * as T from "three";
import type { Context, Control, Model, Pose, SceneSpec, State } from "@/shared/threejs/lab/types";
import { treeAtlas } from "@/shared/threejs/effects/treeAtlas";
import { buildHydraulics, buildStructures, createWaterOptics, installHoists,
  installLevelBuoy, makeLandscape, makeSky } from "./engine/index.js";
import { gateRotation } from "./engine/site.ts";
import { advance, applyProfile, initialFlow, keys, profiles } from "./flow";
import { views, targets } from "./views";
import concreteUrl from "./assets/hydro-concrete.webp?url";
import rockUrl from "@/shared/threejs/assets/hydro-rock.webp?url";
import hoistUrl from "./assets/hydro-hoist.glb?url";
import plungeUrl from "./assets/hydro-splash.webp?url";
import floodUrl from "./assets/hydro-splash-flood.webp?url";
import dropletsUrl from "./assets/hydro-spray-atlas.png?url";
import densityUrl from "./assets/hydro-spray-density.png?url";

function lighting({ renderer, scene, compact }: Context): void {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.025;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.fog = new T.FogExp2(0xa4bfca, .00135);
  const sun = new T.DirectionalLight(0xffebc9, 3.05);
  sun.position.set(-150, 197, 80);
  sun.target.position.set(2, 21, -6);
  sun.castShadow = true;
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const software = info && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
  sun.shadow.mapSize.setScalar(software || compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -159, right: 159, top: 106, bottom: -104, near: 1, far: 590 });
  sun.shadow.bias = -.00029;
  sun.shadow.normalBias = .18;
  scene.add(sun, sun.target, new T.HemisphereLight(0xe1efff, 0xb2ac82, 1.48));
  makeSky(scene);
}

function create(ctx: Context): Model {
  const { scene, renderer, cam, canvas, invalidate } = ctx;
  lighting(ctx);
  const flow = initialFlow();
  let disposed = false, assets = 0, epoch = 0, shadowDirty = true;
  let lastShadow = -Infinity, lastTime = -1, lastView = -1;
  function ready(): void {
    if (disposed) return;
    shadowDirty = true;
    assets++;
    lastShadow = -Infinity;
    epoch++;
    invalidate();
  }

  const loader = new T.TextureLoader();
  function stone(url: string): T.Texture {
    const texture = loader.load(url, ready);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  const structures = buildStructures(scene, stone(concreteUrl));
  makeLandscape(scene, stone(rockUrl), treeAtlas(), structures.waterline);
  const water = buildHydraulics(scene, { renderer, plungeUrl, floodUrl, dropletsUrl, densityUrl, invalidate });
  const optics = createWaterOptics(renderer, scene, cam, water.surfaces);
  const hoists = installHoists(scene, { url: hoistUrl, onReady: ready });
  const gauge = installLevelBuoy(scene);

  function frame(s: State, dt: number): void {
    const reset = lastTime < 0 || s.t < lastTime;
    const changed = advance(flow, s.values, dt, reset || s.paused);
    const snap = reset || (s.paused && changed);
    if (snap || lastView !== s.view) epoch++;
    shadowDirty ||= changed || reset;
    if (snap) lastShadow = -Infinity;
    lastTime = s.t;
    lastView = s.view;
    const { level, tail, openings, flows, head } = flow;
    hoists.update(openings);
    structures.waterline.value = water.lake.position.y = level;
    water.tail.position.y = tail;
    gauge.update(level, s.t);
    for (const [i, gate] of structures.gateGroups.entries()) {
      gate.rotation.x = gateRotation(openings[i]);
      const { sheet, jet } = water.bays[i];
      sheet.material.uniforms.picked.value = jet.material.uniforms.picked.value = Number(s.selected === i);
    }
    water.update(s.t, head, openings, flows, canvas.height, snap);
    water.lake.userData.epoch = water.tail.userData.epoch = epoch;
  }

  return {
    targets: targets(structures, water, gauge.buoy, flow),
    camera: (s: State): Pose => [...views[s.view]],
    frame,
    beforeRender(): void {
      const now = performance.now();
      if (shadowDirty && now - lastShadow > 220) {
        renderer.shadowMap.needsUpdate = true;
        lastShadow = now;
        shadowDirty = false;
      }
      optics.capture(now, canvas.width, canvas.height, epoch, Number(assets === 3));
    },
    dispose(): void {
      disposed = true;
      hoists.dispose();
      optics.dispose();
      water.dispose();
    },
  };
}

export const spec: SceneSpec = {
  title: "智能水利枢纽",
  english: "HYDRO WORKS",
  near: .45, far: 4350, minDistance: 2.6,
  views: ["全景", "泄洪", "库区", "启闭机", "厂房"],
  controls: [
    { key: "profile", label: "工况", initial: 0,
      options: profiles.map((item: typeof profiles[number]): string => item.label) },
    { key: "level", label: "水位", min: 137, max: 146, step: .1, initial: profiles[0].level, unit: "m" },
    ...keys.map((key: string, i: number): Control => ({
      key, label: (i + 1) + " 号闸", initial: profiles[0].gates[i], unit: "%",
    })),
  ],
  onChange(key: string, values: Record<string, number>): void {
    if (key === "profile") applyProfile(values.profile, values);
  },
  create,
};
