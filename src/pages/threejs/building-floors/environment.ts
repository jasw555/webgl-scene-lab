import type { CanvasTexture } from "three";
export { treeAtlas } from "../../../shared/threejs/effects/treeAtlas.ts";
import { texture } from "./kit";
import { random } from "./plan";

/** 远处楼群和幕墙共用一张程序化环境图。不同景深的楼群分别绘制，灯光分组点亮。 */
export function skyline(): CanvasTexture {
  const rng = random(703);
  return texture(2048, 1024, (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#030e25");
    sky.addColorStop(.38, "#133962");
    sky.addColorStop(.52, "#476180");
    sky.addColorStop(.73, "#172d44");
    sky.addColorStop(1, "#081b2b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let layer = 0; layer < 4; layer++) {
      let x = -10;
      while (x < w) {
        const width = (21 + 22 * rng()) * (1 + layer * .5);
        const top = 485 + layer * 74 - (75 + layer * 36) * rng() ** 2;
        const face = x + width * (.54 + .32 * rng());
        ctx.fillStyle = ["#233c59", "#162b47", "#102441", "#0b1b32"][layer];
        ctx.fillRect(x, top, width, h - top);
        ctx.fillStyle = "rgba(4,12,25,.46)";
        ctx.fillRect(face, top, x + width - face, h - top);
        ctx.fillStyle = "#7491ad66";
        ctx.fillRect(x, top, width, 1);
        if (rng() > .45) {
          ctx.fillStyle = "#142941";
          ctx.fillRect(x + width * .18, top - 9, width * .51, 9);
          ctx.fillRect(x + width * .27, top - 23, 1.2, 23);
          ctx.fillStyle = "#ea8366";
          ctx.fillRect(x + width * .27, top - 23, 1.8, 1.5);
        }
        const step = 3 + layer * 1.27;
        for (let y = top + 6; y < h; y += step * 1.43) {
          const hue = rng() < .45 ? "#ffcf8a" : "#b8dcff";
          const chance = rng() ** 2 * .77;
          for (let i = x + 2; i < x + width - 2; i += step) {
            ctx.fillStyle = rng() < chance ? hue : "#476787";
            ctx.globalAlpha = (.16 + rng() * .64) * (i < face ? 1 : .65);
            ctx.fillRect(i, y, step * .69, step * .98);
          }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#4775a340";
        ctx.fillRect(face, top, 1.4, h - top);
        ctx.fillRect(x, top, 1.4, h - top);
        x += width + rng() * 14;
      }
    }
    ctx.filter = "blur(.95px)";
    ctx.drawImage(ctx.canvas, 0, 0);
  });
}
