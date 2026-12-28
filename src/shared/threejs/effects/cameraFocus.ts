import { MathUtils, Spherical, Vector3 } from "three";

export interface CameraFocus {
  moveTo(nextPosition: Vector3, nextTarget: Vector3, duration: number): void;
  update(deltaSeconds: number): void;
  cancel(): void;
}

/** 原地更新相机位置与注视点，时间单位为秒。调用方负责更新相机朝向或轨道控制器。 */
export function createCameraFocus(position: Vector3, target: Vector3): CameraFocus {
  const startTarget = new Vector3();
  const endTarget = new Vector3();
  const endPosition = new Vector3();
  const offset = new Vector3();
  const start = new Spherical();
  const end = new Spherical();
  let elapsed = 0;
  let seconds = 0;

  function finish(): void {
    position.copy(endPosition);
    target.copy(endTarget);
    seconds = 0;
  }

  function moveTo(nextPosition: Vector3, nextTarget: Vector3, duration: number): void {
    endPosition.copy(nextPosition);
    endTarget.copy(nextTarget);
    if (duration <= 0) return finish();

    // 每次从当前视角重新取样，中途切换部件时镜头位置保持连续。
    startTarget.copy(target);
    start.setFromVector3(offset.subVectors(position, target));
    end.setFromVector3(offset.subVectors(endPosition, endTarget));
    const angle = end.theta - start.theta;
    end.theta = start.theta + Math.atan2(Math.sin(angle), Math.cos(angle));
    elapsed = 0;
    seconds = duration;
  }

  function update(deltaSeconds: number): void {
    if (seconds === 0 || deltaSeconds <= 0) return;
    elapsed += deltaSeconds;
    if (elapsed >= seconds) return finish();

    // 相对注视点插值半径和角度，避免从两侧切换时沿直线穿过目标。
    const progress = MathUtils.smoothstep(elapsed, 0, seconds);
    target.lerpVectors(startTarget, endTarget, progress);
    position.setFromSphericalCoords(
      MathUtils.lerp(start.radius, end.radius, progress),
      MathUtils.lerp(start.phi, end.phi, progress),
      MathUtils.lerp(start.theta, end.theta, progress),
    ).add(target);
  }

  function cancel(): void {
    seconds = 0;
  }

  return { moveTo, update, cancel };
}
