import { ConstantProperty, KmlDataSource } from "cesium";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { focusArea } from "@/shared/cesium/effects/camera";

// KML 颜色顺序是 aabbggrr；高度单位为米，absolute 避免坐标中的高程被默认贴地模式忽略。
const KML_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>合成 KML 示范数据</name>
<Style id="route"><LineStyle><color>ff5acbff</color><width>5</width></LineStyle></Style>
<Style id="zone"><LineStyle><color>fff0fff0</color><width>2</width></LineStyle><PolyStyle><color>aa83d759</color></PolyStyle></Style>
<Placemark id="station"><name>模拟观测站</name><description>本地合成点位，仅用于 KML 加载示例。</description>
<Point><altitudeMode>absolute</altitudeMode><coordinates>114.2,30.55,28000</coordinates></Point></Placemark>
<Placemark id="route"><name>合成巡检路线</name><styleUrl>#route</styleUrl><LineString><altitudeMode>absolute</altitudeMode>
<coordinates>113.8,30.3,18000 114.0,30.7,25000 114.45,30.8,18000 114.65,30.35,18000</coordinates></LineString></Placemark>
<Placemark id="zone"><name>合成作业范围</name><styleUrl>#zone</styleUrl><Polygon><extrude>1</extrude><altitudeMode>absolute</altitudeMode>
<outerBoundaryIs><LinearRing><coordinates>114.0,30.25,10000 114.4,30.25,10000 114.4,30.5,10000 114.0,30.5,10000 114.0,30.25,10000</coordinates></LinearRing></outerBoundaryIs>
</Polygon></Placemark></Document></kml>`;

/** 本地 Blob 不依赖远程 KML；解析失败或取消时销毁 KML 持有的 ScreenOverlay 等非实体资源。 */
export async function setup(viewer: Viewer, report: (message: string) => void): Promise<ExampleSession> {
  const source = new KmlDataSource({ camera: viewer.camera, canvas: viewer.canvas, credit: "本地合成 KML 示例" });
  try {
    await source.load(new Blob([KML_SAMPLE], { type: "application/vnd.google-earth.kml+xml" }));
  } catch (error: unknown) {
    source.destroy();
    if (viewer.isDestroyed()) return {};
    throw new Error(`KML 解析失败：${error instanceof Error ? error.message : "无法解析数据"}`);
  }
  if (viewer.isDestroyed()) { source.destroy(); return {}; }
  await viewer.dataSources.add(source);
  // 集合在 await 期间 removeAll 时会跳过 pending add，未入集合的 KML 仍需自行清理。
  // 当前 KmlDataSource.destroy 仅清空 ScreenOverlay，允许重复调用，也不提供 isDestroyed。
  if (viewer.isDestroyed()) { source.destroy(); return {}; }
  let disposed = false;
  let labelsVisible = true;
  const active = (): boolean => !disposed && !viewer.isDestroyed();
  focusArea(viewer);
  report("已从内存 Blob 解析 KML：合成观测站、巡检线和作业面；无外部数据请求。");
  return {
    actions: [
      { label: "显示 / 隐藏 KML", pressed: (): boolean => source.show, run: (): void => { if (active()) { source.show = !source.show; viewer.scene.requestRender(); } } },
      { label: "显示 / 隐藏名称", pressed: (): boolean => labelsVisible, run: (): void => {
        if (!active()) return;
        labelsVisible = !labelsVisible;
        for (const entity of source.entities.values) if (entity.label) entity.label.show = new ConstantProperty(labelsVisible);
        viewer.scene.requestRender();
      } },
      { label: "定位 KML 数据", run: (): void => { if (active()) focusArea(viewer); } },
    ],
    sliders: [{ id: "kml-line-width", label: "路线宽度", min: 1, max: 12, step: 1, value: 5, unit: "px", onChange: (value: number): void => {
      if (!active()) return;
      for (const entity of source.entities.values) if (entity.polyline) entity.polyline.width = new ConstantProperty(value);
      viewer.scene.requestRender();
    } }],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (!viewer.isDestroyed()) viewer.dataSources.remove(source, true);
    },
  };
}
