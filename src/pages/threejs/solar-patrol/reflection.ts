/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { PANEL_Y, ROW_GAP, ROWS, LENGTH, TILT } from './mission.ts';

import type { PatrolUniforms } from './uniforms';

interface Mirror {
  draw(camera: T.Camera, drone: T.Group, w: number, h: number): void;
  dispose(): void;
}

// 仅飞机倒影所在的一排更新镜面，固定景物使用场站的环境探针。
export function aircraftMirror(renderer: T.WebGLRenderer, scene: T.Scene, uniforms: PatrolUniforms, compact: boolean): Mirror {
  const type = renderer.extensions.has('EXT_color_buffer_float')
    ? T.HalfFloatType
    : T.UnsignedByteType;
  const target = new T.WebGLRenderTarget(1, 1, { type });
  const mirror = new T.PerspectiveCamera();
  mirror.layers.set(1);
  const normal = new T.Vector3(0, Math.cos(TILT), Math.sin(TILT));
  const plane = new T.Plane(normal),
    anchor = new T.Vector3(),
    image = new T.Vector3(),
    spot = new T.Vector3();
  const direction = new T.Vector3(),
    up = new T.Vector3(),
    clear = new T.Color();
  uniforms.aircraftMap.value = target.texture;
  function reflectPoint(point: T.Vector3, out: T.Vector3): T.Vector3 {
    return out.copy(point).addScaledVector(normal, -2 * plane.distanceToPoint(point));
  }
  return {
    draw(camera: T.Camera, drone: T.Group, w: number, h: number): void {
      let best = Infinity,
        chosen = -1;
      for (let row = 0; row < ROWS; row++) {
        const z = -row * ROW_GAP;
        plane.setFromNormalAndCoplanarPoint(normal, anchor.set(0, PANEL_Y, z));
        const height = plane.distanceToPoint(camera.position);
        if (height <= 0) continue;
        reflectPoint(drone.position, image);
        const fraction = height / (height - plane.distanceToPoint(image));
        spot.lerpVectors(camera.position, image, fraction);
        const miss = Math.abs(spot.z - z);
        if (
          fraction > 0 &&
          fraction < 1 &&
          Math.abs(spot.x) < 12 &&
          miss < best &&
          miss < LENGTH / 2 + 0.65
        ) {
          best = miss;
          chosen = row;
        }
      }
      uniforms.mirrorPlane.value =
        chosen < 0 ? 1e5 : PANEL_Y * normal.y - chosen * ROW_GAP * normal.z;
      if (chosen < 0) return;
      plane.constant = -uniforms.mirrorPlane.value;
      reflectPoint(camera.position, mirror.position);
      camera.getWorldDirection(direction).reflect(normal);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal);
      mirror.up.copy(up);
      mirror.lookAt(direction.add(mirror.position));
      mirror.updateMatrixWorld();
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      uniforms.mirrorProjection.value.multiplyMatrices(
        mirror.projectionMatrix,
        mirror.matrixWorldInverse,
      );
      const scale = compact ? 0.42 : 0.62;
      target.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
      uniforms.mirrorTexel.value.set(1 / target.width, 1 / target.height);
      const background = scene.background,
        previous = renderer.getRenderTarget(),
        alpha = renderer.getClearAlpha();
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.getClearColor(clear);
      scene.background = null;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear, alpha);
      renderer.shadowMap.autoUpdate = shadows;
      scene.background = background;
    },
    dispose(): void {
      target.dispose();
    },
  };
}
