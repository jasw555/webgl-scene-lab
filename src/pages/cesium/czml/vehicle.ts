export const CZML_START = "2026-01-01T00:00:00Z";
export const CZML_STOP = "2026-01-01T00:02:00Z";

interface CzmlDocument {
  id: "document";
  name: string;
  version: "1.0";
  clock: { interval: string; currentTime: string; multiplier: number; range: "LOOP_STOP"; step: "SYSTEM_CLOCK_MULTIPLIER" };
}

interface CzmlVehicle {
  id: string;
  name: string;
  availability: string;
  position: { epoch: string; cartographicDegrees: number[]; interpolationAlgorithm: "LINEAR"; interpolationDegree: number };
  point: { pixelSize: number; color: { rgba: number[] }; outlineColor: { rgba: number[] }; outlineWidth: number };
  path: { material: { solidColor: { color: { rgba: number[] } } }; width: number; leadTime: number; trailTime: number; resolution: number };
}

/**
 * 内存 CZML 文件包含文档时钟和三条点位轨迹，所有运动数据为合成。
 * cartographicDegrees 按 [相对 epoch 的秒数, 经度, 纬度, 米高程] 交错存储。
 * 首尾各提供一帧，使 120 秒 LOOP_STOP 回放边界连续；轨迹使用分段线性插值。
 */
export function createCzmlSample(): (CzmlDocument | CzmlVehicle)[] {
  const interval = `${CZML_START}/${CZML_STOP}`;
  const colors = [[71, 225, 213, 255], [255, 172, 75, 255], [166, 136, 255, 255]];
  const vehicles = colors.map((rgba: number[], vehicle: number): CzmlVehicle => {
    const samples: number[] = [];
    for (let index = 0; index <= 8; index += 1) {
      const angle = index / 8 * Math.PI * 2 + vehicle * 0.6;
      samples.push(index * 15, 114.2 + Math.cos(angle) * (0.28 + vehicle * 0.09), 30.55 + Math.sin(angle) * 0.23, 10_000 + vehicle * 6000);
    }
    return {
      id: `vehicle-${vehicle}`, name: `合成巡检轨迹 ${vehicle + 1}`, availability: interval,
      position: { epoch: CZML_START, cartographicDegrees: samples, interpolationAlgorithm: "LINEAR", interpolationDegree: 1 },
      point: { pixelSize: 12, color: { rgba }, outlineColor: { rgba: [255, 255, 255, 255] }, outlineWidth: 2 },
      path: { material: { solidColor: { color: { rgba } } }, width: 3, leadTime: 0, trailTime: 120, resolution: 1 },
    };
  });
  return [{ id: "document", name: "合成 CZML 巡检数据", version: "1.0", clock: {
    interval, currentTime: CZML_START, multiplier: 1, range: "LOOP_STOP", step: "SYSTEM_CLOCK_MULTIPLIER",
  } }, ...vehicles];
}
