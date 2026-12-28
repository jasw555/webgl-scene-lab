import { Cartesian3, Color, Material, PolylineCollection, type PrimitiveCollection } from "cesium";
import { createTrail, type TrailUniforms } from "@/shared/cesium/effects/trail";
import { flylineProgress } from "@/shared/cesium/flylineMath";
import { cablePath, feeder, station, units } from "./layout";
import { world } from "./frame";

interface Routes {
  show(unit: number | null, grid: boolean, wind: boolean): void;
  tick(time: number): void;
}

interface Pulse {
  uniforms: TrailUniforms;
  seconds: number;
  phase: number;
}

export function createRoutes(root: PrimitiveCollection): Routes {
  const cables = new PolylineCollection();
  const wind = new PolylineCollection();
  root.add(cables);
  root.add(wind);
  const paths = [station, ...units].map((site) => {
    const samples = cablePath(site);
    const positions = samples.map(([x, y, z]): Cartesian3 => world(x, y, z));
    const surface = samples.map(([x, y]): Cartesian3 => world(x, y, 0));
    let length = 0;
    for (let i = 1; i < positions.length; i++) length += Cartesian3.distance(positions[i - 1], positions[i]);
    const color = Color.fromCssColorString(site.id ? "#50ffdf" : "#ffb453");
    const line = cables.add({
      positions, id: site.id, width: 2, material: Material.fromType("Color", { color }),
    });
    const { material, uniforms } = createTrail(color);
    uniforms.tailLength = .68;
    const glow = cables.add({ positions, id: site.id, width: 14, material });
    return { line, glow, uniforms, color, id: site.id, positions, surface, seconds: length / 115 };
  });
  // 同一条支路按物理长度排布脉冲，让各段在连接处先后点亮。
  const delays = paths.map(({ id }): number =>
    feeder(id).slice(1).reduce((sum: number, lower: number): number => sum + paths[lower].seconds, 0));
  const periods = paths.map(({ id }): number => Math.max(2.8, paths[(id - 1) % 5 + 1].seconds * 1.68));
  const focus = new PolylineCollection();
  root.add(focus);
  const rings = [station, ...units].map(({ id, x, y }) => {
    const radius = id ? 10 : 34;
    const positions = Array.from({ length: 65 }, (_: unknown, i: number): Cartesian3 => {
      const a = i * Math.PI / 32;
      return world(x + radius * Math.cos(a), y + radius * Math.sin(a), .18);
    });
    return focus.add({
      positions, width: 2, id, material: Material.fromType("Color", { color: new Color(1, .88, .48, .9) }),
    });
  });
  let underwater = true;
  const streams: Pulse[] = [];
  // 每排错开相位，让风迹穿过叶轮平面后逐渐消散。
  for (const site of units) {
    for (let j = 0; j < 6; j++) {
      const positions = Array.from({ length: 17 }, (_: unknown, index: number): Cartesian3 => {
        const t = index / 16;
        const distance = 224 * t - 74;
        const a = j * 2.4 + site.id + t * t * 1.9;
        const r = 12 + j * 3.6 + t * 8;
        return world(site.x - distance * .31 + r * Math.cos(a), site.y + distance, 56 + r * Math.sin(a));
      });
      const { material, uniforms } = createTrail(new Color(.78, 1, .99, .58));
      uniforms.tailLength = .45;
      wind.add({ positions, width: 4, material });
      streams.push({ uniforms, phase: site.id * .2 + j * .47, seconds: 4.5 + j * .31 });
    }
  }

  function show(unit: number | null, grid: boolean, flow: boolean): void {
    const route = feeder(unit ?? 0);
    rings.forEach((ring, index: number): void => { ring.show = unit === index; });
    wind.show = flow && !grid;
    cables.show = grid || unit !== null;
    for (const { line, glow, color, id, surface, positions } of paths) {
      if (grid !== underwater) {
        // 常规视角叠加到海平面，切换海底集电后回到真实埋深。
        line.positions = grid ? positions : surface;
        glow.positions = line.positions;
      }
      const active = route.includes(id) || (unit === 0 && id === 0);
      line.show = grid || active;
      line.width = active ? 4 : 2;
      line.material.uniforms.color = active ? Color.fromCssColorString("#ffd56b") : color.withAlpha(id === 0 ? .88 : .57);
      glow.show = active || grid;
      glow.width = active ? 19 : 9;
    }
    underwater = grid;
  }

  function tick(time: number): void {
    if (cables.show) {
      for (const path of paths) {
        if (!path.glow.show) continue;
        // 同列以到站时间为基准，依次经过各个接头。送出线单独循环。
        path.uniforms.head = path.id === 0 ? flylineProgress(time, path.seconds, 0) :
          ((time + delays[path.id] + path.seconds) % periods[path.id]) / path.seconds;
      }
    }
    if (wind.show) {
      for (const p of streams) p.uniforms.head = flylineProgress(time, p.seconds, p.phase);
    }
  }
  return { show, tick };
}
