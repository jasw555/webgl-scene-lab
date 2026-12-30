import { Cartesian3, Color, CustomDataSource, EntityCluster, PinBuilder, VerticalOrigin } from "cesium";
import type { Entity, Viewer } from "cesium";
import { createSamplePoints } from "@/shared/cesium/dataSamples";
import type { ExampleSession } from "@/shared/cesium/types";

/**
 * EntityCluster 按屏幕像素距离聚合，缩放相机会重新计算分组，不预先合并原始地理点位。
 * 数字图钉按实际数量缓存 Canvas；场景退出时同时移除聚合回调，避免保留纹理引用。
 */
export async function setup(viewer: Viewer, report: (message: string) => void): Promise<ExampleSession> {
  const samples = createSamplePoints(360, true);
  const source = new CustomDataSource("360 个合成站点");
  source.clustering = new EntityCluster({ enabled: true, pixelRange: 45, minimumClusterSize: 3, clusterPoints: true });
  const pins = new PinBuilder();
  const pinCache = new Map<number, HTMLCanvasElement>();
  let disposed = false;
  const active = (): boolean => !disposed && !viewer.isDestroyed();
  const removeClusterListener = source.clustering.clusterEvent.addEventListener((entities: Entity[], cluster: Parameters<EntityCluster.newClusterCallback>[1]): void => {
    if (!active()) return;
    let pin = pinCache.get(entities.length);
    if (!pin) {
      pin = pins.fromText(String(entities.length), entities.length >= 50 ? Color.DARKORANGE : Color.DARKCYAN, 48);
      pinCache.set(entities.length, pin);
    }
    cluster.label.show = false;
    cluster.point.show = false;
    cluster.billboard.show = true;
    cluster.billboard.setImage(`cluster-${entities.length}`, pin);
    cluster.billboard.verticalOrigin = VerticalOrigin.BOTTOM;
  });
  // 批量修改结束后只发一次 collectionChanged，避免为 360 次 add 逐项刷新可视化器。
  source.entities.suspendEvents();
  for (const sample of samples) source.entities.add({
    id: sample.id, name: `合成站点 ${sample.id.slice(7)}`,
    position: Cartesian3.fromDegrees(sample.longitude, sample.latitude, 150),
    point: { pixelSize: 7, color: Color.AQUAMARINE, outlineColor: Color.BLACK, outlineWidth: 1, disableDepthTestDistance: Infinity },
  });
  source.entities.resumeEvents();
  if (viewer.isDestroyed()) { removeClusterListener(); return {}; }
  await viewer.dataSources.add(source);
  if (viewer.isDestroyed()) { removeClusterListener(); return {}; }
  const overview = (): void => {
    if (active()) viewer.camera.setView({ destination: Cartesian3.fromDegrees(114.12, 30.51, 150_000) });
  };
  overview();
  report("已载入 360 个站点。图钉数字是聚合的站点数，放大地图可展开。");
  return {
    actions: [
      { label: "开启 / 关闭聚合", pressed: (): boolean => source.clustering.enabled, run: (): void => {
        if (!active()) return;
        source.clustering.enabled = !source.clustering.enabled;
        report(source.clustering.enabled ? "聚合已开启，图钉显示组内站点数。" : "聚合已关闭，显示全部 360 个站点。");
        viewer.scene.requestRender();
      } },
      { label: "放大查看单点", run: (): void => { if (active()) viewer.camera.setView({ destination: Cartesian3.fromDegrees(113.9, 30.4, 18_000) }); } },
      { label: "站点总览", run: overview },
    ],
    sliders: [
      { id: "cluster-range", label: "聚合像素范围", min: 5, max: 120, step: 5, value: 45, unit: "px", onChange: (value: number): void => {
        if (active()) { source.clustering.pixelRange = value; viewer.scene.requestRender(); }
      } },
      { id: "cluster-minimum", label: "最少聚合点数", min: 2, max: 20, step: 1, value: 3, onChange: (value: number): void => {
        if (active()) { source.clustering.minimumClusterSize = value; viewer.scene.requestRender(); }
      } },
    ],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      removeClusterListener();
      pinCache.clear();
      if (!viewer.isDestroyed()) viewer.dataSources.remove(source, true);
    },
  };
}
