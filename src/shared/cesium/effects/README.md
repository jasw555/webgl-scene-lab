# Cesium 效果与交互

**简体中文** | [English](README.en.md)

每个示例用自己的 `setup.ts` 接收 Viewer，返回操作、可调参数和清理函数。页面选择需要显示的控件并持有专用状态。下列效果也可以直接用于已有的 Viewer。

## 聚焦与清理

```ts
import type { Viewer } from "cesium";
import { focus } from "./camera";
import { createDistrict } from "./district";
import { removeEntities } from "./entities";
import type { ExampleSession } from "../types";

export function setup(viewer: Viewer): ExampleSession {
  const { center, entities } = createDistrict(viewer);
  return {
    actions: [{ label: "聚焦街区", run: (): void => focus(viewer, 0, center, 1200) }],
    dispose: (): void => removeEntities(viewer, entities),
  };
}
```

[focus](camera.ts) 的朝向和俯仰按弧度传入，视距单位为米。聚焦后解除相机参考系锁定，用户仍可旋转和缩放。回到全局视角可调用 `globeView(viewer)`。

## 按需接入

| 效果 | 调用与释放 | 实际示例 |
| --- | --- | --- |
| [沿线尾迹](trail.ts) | `createTrail(color)` 返回材质和参数。将材质绑定到线，按帧更新 `head`、`tailLength` 和 `intensity`。暂停时停止推进，退出时解绑帧事件并释放拥有该材质的图元 | [迁徙飞线](../../../pages/cesium/flylines/setup.ts) |
| [绘制](sketch.ts) | `createSketch` 管理点位和预览，`attachSketchInput` 绑定鼠标。页面决定点击和结束行为。退出时销毁事件处理器，再调用 `sketch.dispose()` | [绘制](../../../pages/cesium/drawing/setup.ts) |
| [测量](measurement.ts) | `measure` 复用布点、撤销与清理，传入线或多边形类型以及结果计算函数。把返回的会话交给当前页管理 | [距离](../../../pages/cesium/distance/setup.ts) · [面积](../../../pages/cesium/area/setup.ts) |
| [地形](terrain.ts) | `configureTerrain(viewer)` 返回采样用的 `provider` 和 `dispose`。异步采样后先检查 Viewer 是否仍有效，失败、取消或退出时释放 | [地形剖面](../../../pages/cesium/terrain-profile/setup.ts) |
| [在线影像](onlineImagery.ts) | `openImagery` 使用页面传入的影像来源并返回会话。保留会话清理函数，使离场后的请求不再更新图层 | [WMS](../../../pages/cesium/wms/setup.ts) · [WMTS](../../../pages/cesium/wmts/setup.ts) |

[useCesiumViewer](../useCesiumViewer.ts) 会在卸载或重置时先释放会话，再销毁 Viewer。页面通过 `viewer.run` 调用交互时会自动请求一帧。自有帧事件和异步操作中更新场景后，按需调用 `viewer.scene.requestRender()`。可参考[影像卷帘](../../../pages/cesium/split/index.tsx)的本地状态和[海上风场](../../../pages/cesium/offshore-wind/index.tsx)的专用弹窗。
