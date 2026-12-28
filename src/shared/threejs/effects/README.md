# Three.js 交互效果

下面三个片段可单独使用。导入路径相对本目录，实例在场景初始化时创建一次。`invalidate(): void` 由宿主提供，用来请求下一帧。已有连续渲染循环时可以省略这些请求。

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
