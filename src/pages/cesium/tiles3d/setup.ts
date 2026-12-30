import {
  Cesium3DTileset, Cesium3DTileStyle, Cesium3DTileColorBlendMode, HeadingPitchRange, Math as CesiumMath,
} from "cesium";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { assetDirectory, errorMessage } from "../../../shared/cesium/effects/modelAssets.ts";

/**
 * fromUrl 解析瓦片集入口后，内容瓦片仍会按视角继续异步加载，因此单独监听 tileLoad/tileFailed。
 * 加入 scene.primitives 后由集合持有瓦片集；默认 remove 会销毁资源，尚未加入的晚到结果则由本函数销毁。
 */
export async function setup(viewer: Viewer, report: (message: string) => void): Promise<ExampleSession> {
  let tileset: Cesium3DTileset;
  try {
    tileset = await Cesium3DTileset.fromUrl(`${assetDirectory}tileset.json`, {
      maximumScreenSpaceError: 8,
    });
  } catch (error: unknown) {
    if (viewer.isDestroyed()) return {};
    throw new Error(`3D Tiles 加载失败：${errorMessage(error)}`);
  }
  // 切换示例可能先销毁 Viewer；晚到的异步资源仍需主动释放。
  if (viewer.isDestroyed()) {
    tileset.destroy();
    return {};
  }
  viewer.scene.primitives.add(tileset);
  tileset.colorBlendMode = Cesium3DTileColorBlendMode.MIX;
  tileset.colorBlendAmount = 0.7;
  let disposed = false;
  let colored = false;
  const removeLoadListener = tileset.tileLoad.addEventListener((): void => {
    if (!disposed && !viewer.isDestroyed()) {
      report('本地 3D Tiles 建筑已载入：可检查包围盒与主题着色。');
      viewer.scene.requestRender();
    }
  });
  const removeFailureListener = tileset.tileFailed.addEventListener((error: unknown): void => {
    if (!disposed && !viewer.isDestroyed()) report(`模型瓦片加载失败：${errorMessage(error)}`);
  });
  const focus = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    void viewer.zoomTo(tileset, new HeadingPitchRange(CesiumMath.toRadians(30), CesiumMath.toRadians(-25), 380))
      .catch((error: unknown): void => {
        if (!disposed && !viewer.isDestroyed()) report(`场景定位失败：${errorMessage(error)}`);
      });
  };
  focus();
  report('模型内容加载中，正在载入本地 3D Tiles 建筑瓦片…');
  return {
    actions: [
      { label: '定位场景', run: focus },
      {
        label: '开关包围盒',
        pressed: (): boolean => tileset.debugShowBoundingVolume,
        run: (): void => {
          if (disposed || viewer.isDestroyed()) return;
          tileset.debugShowBoundingVolume = !tileset.debugShowBoundingVolume;
          viewer.scene.requestRender();
          report(tileset.debugShowBoundingVolume ? '已显示瓦片包围盒。' : '已隐藏瓦片包围盒。');
        },
      },
      {
        label: '切换主题着色',
        pressed: (): boolean => colored,
        run: (): void => {
          if (disposed || viewer.isDestroyed()) return;
          colored = !colored;
          tileset.style = colored ? new Cesium3DTileStyle({ color: "color('#55e5bc')" }) : undefined;
          viewer.scene.requestRender();
          report(colored ? '已应用青绿主题着色。' : '已恢复建筑原始材质。');
        },
      },
    ],
    dispose: (): void => {
      // 生命周期清理可能被重复调用；先标记退出，再移除监听，避免清理触发的事件继续更新界面。
      if (disposed) return;
      disposed = true;
      removeLoadListener();
      removeFailureListener();
      // 必须先检查 Viewer，再访问 scene；Viewer 先被销毁时，仅检查独立持有的瓦片集是否尚需释放。
      if (!viewer.isDestroyed()) viewer.scene.primitives.remove(tileset);
      else if (!tileset.isDestroyed()) tileset.destroy();
    },
  };
}
