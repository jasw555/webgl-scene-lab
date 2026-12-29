import {
  Cartesian3, ConstantProperty, HeadingPitchRange, HeadingPitchRoll, Math as CesiumMath, ModelGraphics,
  Transforms,
} from "cesium";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { assetDirectory, errorMessage } from "../../../shared/cesium/effects/modelAssets.ts";

/**
 * 先读取并检查本地 GLB 魔数，再交给 Entity 的 ModelGraphics 异步解析与渲染。
 * GPU 模型跟随 Entity/Viewer 回收；此会话另行持有 Blob URL，必须保留到退出，不能在 fetch 完成时就撤销。
 */
export async function setup(viewer: Viewer, report: (message: string) => void): Promise<ExampleSession> {
  let modelUrl: string;
  try {
    const response = await fetch(`${assetDirectory}buildings.glb`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength < 12 || new DataView(bytes).getUint32(0, true) !== 0x46546c67) {
      throw new Error('资源不是有效的 GLB 文件');
    }
    if (viewer.isDestroyed()) return {};
    modelUrl = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  } catch (error: unknown) {
    if (viewer.isDestroyed()) return {};
    throw new Error(`模型加载失败：${errorMessage(error)}`);
  }
  const position = Cartesian3.fromDegrees(116.391, 39.906, 0);
  const model = new ModelGraphics({
    uri: modelUrl,
    scale: 1,
    runAnimations: false,
  });
  const entity = viewer.entities.add({
    name: '建筑模型 · glTF 2.0',
    position,
    // HPR 在该地理位置的局部 ENU 坐标架中定义；输入为弧度，避免将地固坐标旋转误作模型朝向。
    orientation: Transforms.headingPitchRollQuaternion(position, new HeadingPitchRoll()),
    model,
  });
  let disposed = false;
  let focusId = 0;
  const focus = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    // 新定位会让上一次 zoomTo 以 false 结束，只有当前请求可以更新提示。
    const id = ++focusId;
    const isCurrent = (): boolean => id === focusId && !disposed && !viewer.isDestroyed();
    void viewer.zoomTo(entity, new HeadingPitchRange(CesiumMath.toRadians(30), CesiumMath.toRadians(-25), 360))
      .then((focused: boolean): void => {
        if (!isCurrent()) return;
        if (!focused) {
          report('未能定位建筑，请检查模型资源或重试。');
          return;
        }
        report('建筑已载入。拖动滑块调整朝向和大小。');
        viewer.scene.requestRender();
      })
      .catch((error: unknown): void => {
        if (isCurrent()) report(`模型加载失败：${errorMessage(error)}`);
      });
  };
  focus();
  report('正在加载建筑，载入后镜头会移到模型处…');
  return {
    actions: [{ label: '定位模型', run: focus }],
    sliders: [
      {
        id: 'model-heading', label: '模型朝向', min: 0, max: 360, step: 1, value: 0, unit: '°',
        onChange: (value: number): void => {
          if (disposed || viewer.isDestroyed()) return;
          entity.orientation = new ConstantProperty(Transforms.headingPitchRollQuaternion(
            position, new HeadingPitchRoll(CesiumMath.toRadians(value), 0, 0),
          ));
          viewer.scene.requestRender();
        },
      },
      {
        id: 'model-scale', label: '模型比例', min: 0.3, max: 2, step: 0.1, value: 1, unit: '×',
        onChange: (value: number): void => {
          if (disposed || viewer.isDestroyed()) return;
          model.scale = new ConstantProperty(value);
          viewer.scene.requestRender();
        },
      },
    ],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (!viewer.isDestroyed()) viewer.entities.remove(entity);
      URL.revokeObjectURL(modelUrl);
    },
  };
}
