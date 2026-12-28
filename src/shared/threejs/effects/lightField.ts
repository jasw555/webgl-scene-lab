/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { tau } from "./math.ts";

// 用半浮点全景贴图为金属表面提供条形灯反射。
export function lightField(scene: T.Scene): void {
  const w = 256,
    h = 128,
    pixels = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const y = Math.sin((j / h - 0.5) * Math.PI);
    for (let i = 0; i < w; i++) {
      const a = (i / w) * tau;
      const idx = (j * w + i) * 4;
      const horizon = Math.exp(-Math.abs(y) * 8);
      const plate = Math.max(Math.cos(a * 6), 0) ** 16;
      const strip = (y > 0.4 && y < 0.54 ? 3.5 : 0) + (y > 0.79 && y < 0.95 ? 1.2 : 0);
      const v =
        0.038 +
        0.11 * horizon +
        0.8 * plate * Number(y > -0.11 && y < 0.55) +
        strip * (0.25 + 0.94 * plate);
      pixels[idx] = T.DataUtils.toHalfFloat(v * .63);
      pixels[idx + 1] = T.DataUtils.toHalfFloat(v * .81);
      pixels[idx + 2] = T.DataUtils.toHalfFloat(v * 1.13);
      pixels[idx + 3] = 0x3c00;
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  scene.environment = map;
}
