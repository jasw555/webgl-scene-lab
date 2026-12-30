import { useEffect, useRef, type RefObject } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import type { RapierRigidBody } from "@react-three/rapier";
import { Plane, Raycaster, Vector2, Vector3 } from "three";
import { constrainHand } from "./motion";

interface Grab {
  pointer: number | null;
  dragged: boolean;
  target: Vector3;
  start: Vector2;
  offset: Vector3;
  plane: Plane;
}

interface GrabControl {
  grab: RefObject<Grab>;
  press: (event: ThreeEvent<PointerEvent>) => void;
}

export function useGrab(body: RefObject<RapierRigidBody>, flip: () => void): GrabControl {
  const { gl, camera } = useThree();
  const canvas = gl.domElement;
  const state = useRef<Grab>({
    pointer: null, dragged: false, start: new Vector2(), offset: new Vector3(),
    target: new Vector3(), plane: new Plane(new Vector3(0, 0, 1)),
  });
  const press = (event: ThreeEvent<PointerEvent>): void => {
    const grab = state.current;
    if (grab.pointer !== null || !event.isPrimary || event.button !== 0) return;
    event.stopPropagation();
    canvas.setPointerCapture(event.pointerId);
    canvas.style.setProperty("cursor", "grabbing");
    grab.pointer = event.pointerId;
    grab.dragged = false;
    grab.start.set(event.clientX, event.clientY);
    grab.target.copy(body.current.translation());
    grab.offset.copy(grab.target).sub(event.point);
    grab.plane.constant = -event.point.z;
    body.current.wakeUp();
  };
  useEffect((): (() => void) => {
    const grab = state.current;
    const ray = new Raycaster();
    const pointer = new Vector2();
    function move(event: PointerEvent): void {
      if (event.pointerId !== grab.pointer) return;
      if (!grab.dragged && Math.hypot(event.clientX - grab.start.x, event.clientY - grab.start.y) < 5) return;
      grab.dragged = true;
      const rect = canvas.getBoundingClientRect();
      pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
      ray.setFromCamera(pointer, camera);
      if (ray.ray.intersectPlane(grab.plane, grab.target)) constrainHand(grab.target.add(grab.offset));
    }
    function cancel(): void {
      const id = grab.pointer;
      grab.pointer = null;
      if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      canvas.style.removeProperty("cursor");
    }
    function release(event: PointerEvent): void {
      if (event.pointerId !== grab.pointer) return;
      if (!grab.dragged && event.type === "pointerup") flip();
      cancel();
    }
    const wasTouchAction = canvas.style.touchAction;
    canvas.style.setProperty("touch-action", "none");
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("lostpointercapture", release);
    window.addEventListener("blur", cancel);
    return (): void => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("lostpointercapture", release);
      window.removeEventListener("blur", cancel);
      cancel();
      canvas.style.setProperty("touch-action", wasTouchAction);
    };
  }, [canvas, camera, flip]);
  return { grab: state, press };
}
