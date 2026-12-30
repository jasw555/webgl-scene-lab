import { OpenStreetMapImageryProvider, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  const base = viewer.imageryLayers.get(0);
  let online: ReturnType<typeof viewer.imageryLayers.addImageryProvider> | undefined;
  let onlineFailed = false;
  let removeErrorListener: (() => void) | undefined;
  let disposed = false;
  const original = { brightness: base.brightness, alpha: base.alpha };
  return {
    actions: [
      { label: "本地自然地球", pressed: (): boolean => !online?.show, run: (): void => { if (disposed || viewer.isDestroyed()) return; if (online) online.show = false; viewer.scene.requestRender(); report("当前为 Natural Earth II 底图，适合查看大范围地貌。"); } },
      { label: "OpenStreetMap", pressed: (): boolean => online?.show === true, run: (): void => {
        if (disposed || viewer.isDestroyed()) return;
        if (online && onlineFailed) {
          // Cesium 会把失败瓦片记为 FAILED；show=false/true 不会清空该缓存。
          // 用户明确重试时替换图层和 provider，同时撤掉旧监听；正常显隐仍复用原层。
          removeErrorListener?.();
          removeErrorListener = undefined;
          viewer.imageryLayers.remove(online, true);
          online = undefined;
        }
        if (!online) {
          onlineFailed = false;
          const provider = new OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/", maximumLevel: 19 });
          removeErrorListener = provider.errorEvent.addEventListener((): void => {
            if (disposed || viewer.isDestroyed() || !online || online.isDestroyed()) return;
            onlineFailed = true;
            // 已切回本地时只记录失败缓存，重试仍需换层。
            if (!online.show) return;
            report("在线地图暂时不可用，已显示本地底图；可再次点击 OpenStreetMap 重试。");
            online.show = false;
            viewer.scene.requestRender();
          });
          online = viewer.imageryLayers.addImageryProvider(provider);
          online.brightness = base.brightness;
          online.alpha = base.alpha;
        }
        online.show = true;
        viewer.scene.requestRender();
        report("已切换到 OpenStreetMap 在线底图。");
      } },
    ],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      removeErrorListener?.();
      if (!viewer.isDestroyed()) {
        if (online) viewer.imageryLayers.remove(online, true);
        if (!base.isDestroyed()) { base.brightness = original.brightness; base.alpha = original.alpha; }
        viewer.scene.requestRender();
      }
    },
    sliders: [
      { id: "brightness", label: "亮度", min: 0.2, max: 2, step: 0.05, value: 1, onChange: (value: number): void => { base.brightness = value; if (online) online.brightness = value; } },
      { id: "alpha", label: "透明度", min: 0, max: 1, step: 0.05, value: 1, onChange: (value: number): void => { base.alpha = value; if (online) online.alpha = value; } },
    ],
  };
}
