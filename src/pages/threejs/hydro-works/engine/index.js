/* SPDX-License-Identifier: MIT */
// 独立导出水体、坝体与启闭机，可在不同镜头、光照或库区地形中复用。
export { buildHydraulics } from "./hydraulics.js";
export { createWaterOptics } from "./water-optics.js";
export { buildStructures } from "./structures.js";
export { installHoists } from "./hoist.js";
export { installLevelBuoy } from "./level-buoy.js";
export { makeLandscape, makeSky } from "./landscape.js";
