import { Raycaster, Vector2, type Camera, type Object3D, type Mesh, type Intersection } from "three";

export interface PickTargets<Id> {
  pickable: Mesh[];
  owner: ReadonlyMap<Object3D, Id>;
  hitTest?(ray: Raycaster, click: boolean): Id | null;
  /** 合批或跨区网格可按交点进一步定位。 */
  resolveHit?(id: Id, hit: Intersection<Mesh>): Id;
}

/** 仅对登记的网格做单层射线检测，忽略装饰以及旋转、缩放手势。 */
export function bindPicking<Id>(
  canvas: HTMLCanvasElement, camera: Camera, model: PickTargets<Id>,
  select: (part: Id | null) => void, hover: (part: Id | null) => void,
): () => void {
  const ray = new Raycaster();
  const pointer = new Vector2();
  let down: PointerEvent | null = null;
  let dragged = false;
  function pick(event: PointerEvent): Id | null {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    const custom = model.hitTest?.(ray, event.type === "pointerup");
    if (custom != null) return custom;
    const hit = ray.intersectObjects<Mesh>(model.pickable, false)[0];
    if (!hit) return null;
    const id = model.owner.get(hit.object);
    if (id === undefined) return null;
    return model.resolveHit?.(id, hit) ?? id;
  }
  function start(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0) { dragged = true; return; }
    down = event;
    dragged = false;
  }
  function move(event: PointerEvent): void {
    if (down && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) > 5) dragged = true;
    if (event.pointerType === "mouse") hover(event.buttons ? null : pick(event));
  }
  function end(event: PointerEvent): void {
    if (event.pointerId === down?.pointerId && !dragged) select(pick(event));
    down = null;
  }
  function leave(): void { down = null; hover(null); }
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", leave);
  canvas.addEventListener("pointerleave", leave);
  return (): void => {
    canvas.removeEventListener("pointerdown", start);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", end);
    canvas.removeEventListener("pointercancel", leave);
    canvas.removeEventListener("pointerleave", leave);
  };
}
