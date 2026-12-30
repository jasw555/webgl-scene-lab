# Three.js 交互效果

**简体中文** | [English](README.en.md)

下列效果可以单独使用。导入路径相对本目录，实例在场景初始化时创建一次。`invalidate(): void` 由宿主提供，用来请求下一帧。已有连续渲染循环时可以省略这些请求。

## 1. 悬停和选中部件

拾取目标变化时调用 `showPart`，传入整个部件的网格和模式。选中优先于悬停，移出或取消选择时传空数组。对 `InstancedMesh` 设置高亮会影响整批实例。

```ts
import type { Mesh } from "three";
import { createPartHighlight, type PartHighlightMode } from "./partHighlight";

const highlight = createPartHighlight();

function showPart(meshes: readonly Mesh[], mode: PartHighlightMode): void {
  if (meshes.length) highlight.set(meshes, mode);
  else highlight.clear();
  invalidate();
}
```

例如在点击时调用 `showPart([housing, bolts], "selected")`，其中两个变量均为网格。高亮器支持标准材质及其派生材质。自定义着色器可声明浮点参数 `partHighlight`，在片元着色器内按强度混合选中色。未选中、悬停和选中的值分别为 0、0.38 和 1，其余 uniform 与原材质共享，见[涡扇合金材质](../../../pages/threejs/turbofan/alloy.ts)。卸载时先调用 `highlight.dispose()` 恢复原材质并释放副本，再由场景释放模型。

## 2. 弹窗跟随固定或移动目标

准备相机 `camera`、画布 `canvas` 和弹窗元素 `popup`。画布与弹窗共用一个相对定位容器，弹窗绝对定位在容器左上角。把 `Object3D` 锚点挂在设备或小车上，局部位置决定弹窗指向哪里。

```ts
import type { Object3D } from "three";
import { createAnchorProjector } from "./projectAnchor";

const project = createAnchorProjector();

function placePopup(anchor: Object3D | null): void {
  if (!anchor) {
    popup.hidden = true;
    return;
  }
  camera.updateMatrixWorld();
  const { x, y, visible } = project(anchor, camera, canvas.clientWidth, canvas.clientHeight);
  popup.hidden = !visible;
  if (visible) popup.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
}
```

每帧更新目标和相机后调用 `placePopup(selectedAnchor)`。选择、镜头或画布尺寸变化时请求重绘，小车移动期间逐帧重绘。投影使用 CSS 像素，`visible` 只判断视锥范围。关闭时传 `null`，卸载时由宿主移除弹窗。投影器无需手动释放。

## 3. 聚焦部件，拖动或缩放时接管镜头

使用场景中的 `camera` 和同一相机的 `OrbitControls` 实例 `controls`。点选目标时调用 `focusOn(node)`，每帧绘制前调用 `updateCamera(deltaSeconds)`，时间单位为秒。

```ts
import { Vector3, type Object3D } from "three";
import { createCameraFocus } from "./cameraFocus";

const focus = createCameraFocus(camera.position, controls.target);
let remaining = 0;

function focusOn(node: Object3D): void {
  const target = node.getWorldPosition(new Vector3());
  remaining = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.65;
  focus.moveTo(new Vector3(4, 2, 6).add(target), target, remaining);
  invalidate();
}

function updateCamera(deltaSeconds: number): void {
  focus.update(deltaSeconds);
  controls.update(deltaSeconds);
  remaining = Math.max(0, remaining - deltaSeconds);
  if (remaining > 0) invalidate();
}

function interrupt(): void {
  remaining = 0;
  focus.cancel();
}

controls.addEventListener("start", interrupt);
controls.addEventListener("change", invalidate);

function disposeFocus(): void {
  interrupt();
  controls.removeEventListener("start", interrupt);
  controls.removeEventListener("change", invalidate);
}
```

按模型尺寸调整观察偏移 `(4, 2, 6)`。聚焦期间关闭自动环绕。卸载时调用 `disposeFocus()`，控制器由创建它的场景释放。

## 4. 沿指定方向拆解

在模型组装完成后调用 [createExplodedView](explodedView.ts)。偏移向量按部件父节点的局部坐标填写。页面决定播放速度、暂停与复位，效果只计算位置。参考[风机拆解](../../../pages/threejs/wind-turbine/createTurbine.ts)。

```ts
import { Vector3, type Object3D } from "three";
import { createExplodedView, type ExplodedView } from "./explodedView";

function prepareCover(cover: Object3D): ExplodedView {
  return createExplodedView([{ object: cover, offset: new Vector3(0, 2, 0) }]);
}
```

对同一个实例调用 `setProgress(0.5)` 可以让外盖上移一半距离，调用 `reset()` 回到装配位置。按需绘制的画布在位置变化后请求下一帧。

## 5. 流光和管线

- [createFlowPath](flowPath.ts) 接受沿流向排列的向量数组。把返回的 `mesh` 加入父节点。在帧循环调用 `update(dt, active, running, reduced, progress)`，时间增量用秒。需要拆解联动时额外传入点位数量相同的展开路径，用 `progress` 在两条路径之间插值。返回值表示淡入淡出还需要下一帧。持续流动时页面也要驱动绘制。结束时移除网格并调用 `dispose()`。
- [createPipeFlow](pipeFlow.ts) 接受父节点、路径数组和样式，自动合并管段并挂到父节点。按世界距离重复用 `interval`，按单条管线长度重复用 `loops`。调用 `seek(distance, gain, enabled, accent)` 控制推进、亮度、开关和强调。销毁父场景时释放 `tube` 的几何和材质。参考[地下管网](../../../pages/threejs/subterra/)和[机房到芯片](../../../pages/threejs/flux-core/)。

## 6. 拾取、渲染与释放

| 模块 | 接入位置 | 退出时 |
| --- | --- | --- |
| [bindPicking](meshPicking.ts) | 传入画布、相机、待拾取网格和网格到对象 ID 的映射。合批对象可提供自己的命中检测，未命中返回 `null` | 调用绑定时返回的解绑函数 |
| [lens](lens.ts) | 使用同一个渲染器创建，`tune` 调整曝光、光晕和接触阴影。画布尺寸变化后调用 `resize()`，每帧用 `render` 绘制 | 调用 `dispose()` |
| [lightField](lightField.ts)、[treeAtlas](treeAtlas.ts)、[fabric](fabric.ts) | 创建场景时按需生成环境反射、植被图集和批量几何。模型构件、位置和业务命名保留在本例 | 释放本例拥有的纹理、材质与几何 |
| [useSceneDisposal](useSceneDisposal.ts) | 在 React Three Fiber 页面登记控制器等需要在画布移除前清理的资源 | 调用登记时返回的清理函数，可与页面卸载共用 |
| [disposeScene](disposeScene.ts) | 卸载前停止帧循环和事件监听，先移出由外部缓存持有的对象 | 只清理本场景拥有的资源，渲染器由创建方释放 |

[国际机场](../../../pages/threejs/skyport/index.tsx) 展示了如何自行组合对象选择、相机、时间轴、播放和弹窗。使用 [useScene](../lab/useScene.ts) 时，保持初始化选项引用稳定。通过页面的事件处理函数更新参数，让渲染循环处理连续运动。模型额外持有的渲染目标、外部监听器等在自己的 `dispose` 中清理。
