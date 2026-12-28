/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { canvasMap } from "../../../shared/threejs/effects/fabric.ts";
import { seed } from "../../../shared/threejs/effects/math.ts";

export interface Surfaces {
  paintMap: T.Texture;
  concreteMap: T.Texture;
  grassMap: T.Texture;
}

// 保留混凝土与草地的细纹，面板接缝在本地生成，避免外部纹理影响离线浏览。
export function createSurfaces(): Surfaces {
  const rand = seed(20261020);
  function texture(kind: "concrete" | "ground"): T.CanvasTexture {
    return canvasMap(512, 512, (x: CanvasRenderingContext2D): void => {
      x.fillStyle = kind === 'concrete' ? '#a7bdc5' : '#65766e';
      x.fillRect(0, 0, 512, 512);
      const pixels = x.getImageData(0, 0, 512, 512);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const v = (rand() - 0.5) * (kind === 'ground' ? 30 : 13);
        for (let k = 0; k < 3; k++) pixels.data[i + k] += v;
      }
      x.putImageData(pixels, 0, 0);
      if (kind === 'concrete') {
        x.lineWidth = 0.65;
        x.strokeStyle = '#637e8c32';
        for (let y = 0; y < 512; y += 24) {
          x.beginPath();
          x.moveTo(0, y);
          x.lineTo(512, y);
          x.stroke();
        }
        for (let i = 0; i < 48; i++) {
          const xx = (i * 512) / 48;
          x.strokeStyle = i % 4 ? '#57758619' : '#d5e0e52c';
          x.beginPath();
          x.moveTo(xx, 0);
          x.lineTo(xx, 512);
          x.stroke();
        }
        for (let i = 0; i < 150; i++) {
          const xx = rand() * 512;
          x.fillStyle = '#3b586306';
          x.fillRect(xx, rand() * 450, 1 + rand() * 2, 30 + rand() * 100);
        }
      } else {
        x.strokeStyle = '#94aa9633';
        x.lineWidth = 0.7;
        for (let i = 0; i < 5000; i++) {
          const xx = rand() * 512,
            yy = rand() * 512;
          x.beginPath();
          x.moveTo(xx, yy);
          x.lineTo(xx + rand() * 2, yy - 2 - rand() * 3);
          x.stroke();
        }
      }
    });
  }
  const paintMap = canvasMap(512, 512, (c: CanvasRenderingContext2D): void => {
    c.fillStyle = "#b2c3cc";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#98acb8";
    for (let i = 0; i < 512; i += 32) c.fillRect(i, 0, 1, 512);
    for (let i = 0; i < 512; i += 64) c.fillRect(0, i, 512, 1);
  });
  paintMap.wrapS = paintMap.wrapT = T.RepeatWrapping;
  return { paintMap, concreteMap: texture("concrete"), grassMap: texture("ground") };
}
