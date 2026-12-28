import * as T from 'three';
import { packetTexture } from './field';

export interface PatrolUniforms extends Record<string, T.IUniform> {
  sensor: T.IUniform<T.Vector3>;
  aircraftMap: T.IUniform<T.Texture | null>;
  mirrorProjection: T.IUniform<T.Matrix4>;
  mirrorPlane: T.IUniform<number>;
  mirrorTexel: T.IUniform<T.Vector2>;
  missionTime: T.IUniform<number>;
  packetTable: T.IUniform<T.DataTexture>;
  latestPacket: T.IUniform<number>;
  scanActive: T.IUniform<number>;
  thermal: T.IUniform<number>;
}

export function createUniforms(): PatrolUniforms {
  return {
    sensor: { value: new T.Vector3() },
    aircraftMap: { value: null },
    mirrorProjection: { value: new T.Matrix4() },
    mirrorPlane: { value: 1e5 },
    mirrorTexel: { value: new T.Vector2() },
    missionTime: { value: 0 },
    packetTable: { value: packetTexture() },
    latestPacket: { value: 0 },
    scanActive: { value: 1 },
    thermal: { value: 1 },
  };
}
