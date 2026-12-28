import { CanvasTexture } from 'three';

/** 三种冠型共用透明图集，供园区与光伏场站的实例化树木使用。 */
export function treeAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法绘制树冠');
  let seed = 312;
  const rng = (): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let type = 0; type < 3; type++) {
    const center = 128 + type * 256;
    ctx.strokeStyle = "#4b3930";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(center, 256);
    ctx.lineTo(center - 2, 90);
    ctx.stroke();
    for (let j = 0; j < 56; j++) {
      const f = 1 - j / 56;
      const spread = type === 0 ? f : Math.sqrt(1 - (2 * f - 1) ** 2);
      const y = 28 + f * (type === 2 ? 137 : 165);
      const x = center + spread * (rng() - .5) * 181;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(center, Math.min(232, y + 61));
      ctx.lineTo(x, y);
      ctx.stroke();
      for (let i = 0; i < 84; i++) {
        const angle = rng() * Math.PI * 2;
        const radius = rng() ** .55;
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius;
        const light = 28 + 10 * rng() - dy * 13 - f * 8;
        ctx.fillStyle = `hsl(${106 + rng() * 44} 35% ${light}%)`;
        ctx.beginPath();
        ctx.ellipse(x + dx * 26, y + dy * 21, 3 + rng() * 6, 2 + rng() * 4, angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
