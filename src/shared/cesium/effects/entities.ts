import type { Entity, Viewer } from "cesium";

export function removeEntities(viewer: Viewer, entities: Entity[]): void {
  if (!viewer.isDestroyed()) {
    entities.forEach((entity: Entity): void => { viewer.entities.remove(entity); });
    viewer.scene.requestRender();
  }
  entities.length = 0;
}
