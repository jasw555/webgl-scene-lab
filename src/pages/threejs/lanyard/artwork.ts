import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器无法绘制工牌纹理");
  draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// 用一组旋转椭圆构造工牌的主图案，前后两面使用同一组曲线。
function guilloche(ctx: CanvasRenderingContext2D, back: boolean): void {
  ctx.save();
  ctx.translate(410, 512);
  ctx.rotate(-.56);
  const ink = ctx.createLinearGradient(-360, -180, 340, 180);
  ink.addColorStop(0, "#ff8585");
  ink.addColorStop(.26, "#ffe9ab");
  ink.addColorStop(.52, "#acfff1");
  ink.addColorStop(1, "#24e3ff");
  ctx.strokeStyle = back ? "#2459ff" : ink;
  ctx.lineWidth = back ? 2 : 3;
  for (let i = 0; i < 108; i++) {
    const angle = i * Math.PI / 54;
    ctx.beginPath();
    ctx.ellipse(213 * Math.cos(angle), 140 * Math.sin(angle), 156, 76, angle * 1.5, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

export function makeCardTexture(back: boolean): CanvasTexture {
  return paint(768, 1024, (ctx): void => {
    ctx.beginPath();
    ctx.roundRect(0, 0, 768, 1024, 14);
    ctx.clip();
    const base = ctx.createLinearGradient(180, 0, 580, 950);
    base.addColorStop(0, "#0a1646");
    base.addColorStop(.52, "#183aff");
    base.addColorStop(1, "#090c25");
    ctx.fillStyle = back ? "#f1f6ff" : base;
    ctx.fillRect(0, 0, 768, 1024);
    guilloche(ctx, back);
    ctx.fillStyle = back ? "#122660" : "#fff";
    ctx.font = "bold 77px Arial, sans-serif";
    ctx.fillText(back ? "Scene Lab" : "WebGL", 49, 150);
    ctx.font = "bold 30px monospace";
    ctx.fillText(back ? "LAB / 01" : "SCENE LAB", 552, 144);
    ctx.fillStyle = back ? "#1431cc" : "#f2f7ff";
    ctx.fillRect(0, 841, 768, 183);
    ctx.fillStyle = back ? "#fff" : "#0c1e62";
    ctx.font = "bold 43px Arial, 'Microsoft YaHei', sans-serif";
    ctx.fillText(back ? "WEBGL / 01" : "场景与特效库", 48, 923);
    ctx.font = "bold 26px monospace";
    ctx.fillText(back ? "INTERACTIVE 3D" : "ALL ACCESS  /  001", 50, 972);
    for (let x = 475; x < 715; x += 9) ctx.fillRect(x, 889, 2 + x % 7, 82);
  });
}

export function makeRibbonTexture(): CanvasTexture {
  const texture = paint(128, 768, (ctx): void => {
    ctx.fillStyle = "#123af1";
    ctx.fillRect(0, 0, 128, 768);
    ctx.fillStyle = "#a8fafe";
    ctx.fillRect(5, 0, 5, 768);
    ctx.fillRect(118, 0, 5, 768);
    ctx.save();
    ctx.translate(45, 42);
    ctx.rotate(Math.PI / 2);
    ctx.font = "bold 61px Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("WEBGL  /  SCENE LAB", 0, 0, 682);
    ctx.restore();
    for (let y = 0; y < 768; y += 4) {
      ctx.fillStyle = "#06175d55";
      ctx.fillRect(0, y, 128, 1);
      ctx.fillStyle = "#ffffff25";
      ctx.fillRect(0, y + 1, 128, 1);
    }
  });
  texture.wrapT = RepeatWrapping;
  texture.repeat.y = 2;
  return texture;
}
