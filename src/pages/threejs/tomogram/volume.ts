/* SPDX-License-Identifier: MIT */
export const size = 128;
export const fieldMM = 64;
export const cubeSize = 6;

export interface Flaw {
  name: string;
  voxel: [number, number, number];
  radius: number;
}

// 保留参考铸件的 0.5 毫米体素间距以及三个内部缺陷的位置、半径。
export const flaws: Flaw[] = [
  { name: "气孔", voxel: [97, 65, 67], radius: 5 },
  { name: "缩孔", voxel: [39, 89, 64], radius: 4 },
  { name: "孔洞", voxel: [60, 97, 75], radius: 3 },
];

export function indexAt(x: number, y: number, z: number): number {
  return x + size * (y + size * z);
}

export function worldAt(voxel: number): number {
  return ((voxel + .5) / size - .5) * cubeSize;
}

export function offsetMM(voxel: number): number {
  return (voxel - size / 2) * fieldMM / size;
}

export function createVolume(): Uint8Array<ArrayBuffer> {
  const image = new Uint8Array(size ** 3);
  // 先求各列的金属厚度，只向工件内部写入衰减值；0 是空气，255 标记缺陷。
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x - size / 2, v = y - size / 2;
      const radius = Math.hypot(u, v), theta = Math.atan2(v, u);
      const bolt = Math.hypot(radius - 47, 47 * Math.sin(4 * theta) / 4);
      if (radius < 16 || radius > 57 || bolt < 5) continue;
      const thickness = Math.max(radius < 27 ? 39 : radius < 38 ? 19 : 10,
        radius < 54 && Math.cos(8 * theta) > .94 ? 23 : 0);
      for (let z = size / 2 - thickness; z <= size / 2 + thickness; z++) {
        const grain = Math.abs(Math.sin(x * 236 + y * 832 + z * 72 + x * y * z * .037));
        image[indexAt(x, y, z)] = 159 + Math.floor(39 * grain);
      }
    }
  }
  for (const { voxel: [a, b, c], radius } of flaws) {
    for (let z = c - radius; z <= c + radius; z++) {
      for (let y = b - radius; y <= b + radius; y++) {
        for (let x = a - radius; x <= a + radius; x++) {
          if ((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 > radius ** 2) continue;
          const i = indexAt(x, y, z);
          if (image[i]) image[i] = 255;
        }
      }
    }
  }
  return image;
}
