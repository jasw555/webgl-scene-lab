/** 场景锚点与详情卡片均以画布内的 CSS 像素定位。 */
export function positionLeader(
  line: SVGLineElement, visible: boolean, x1: number, y1: number, x2: number, y2: number,
): void {
  line.style.visibility = visible ? "visible" : "hidden";
  line.x1.baseVal.value = x1;
  line.y1.baseVal.value = y1;
  line.x2.baseVal.value = x2;
  line.y2.baseVal.value = y2;
}
