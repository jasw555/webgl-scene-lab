import * as T from "three";

export interface CampusUniforms extends Record<string, T.IUniform<unknown>> {
  city: T.IUniform<T.Texture>;
  trees: T.IUniform<T.Texture>;
  contact: T.IUniform<T.Texture | null>;
  ambient: T.IUniform<T.Texture | null>;
  day: T.IUniform<number>;
  time: T.IUniform<number>;
  pixels: T.IUniform<number>;
  selected: T.IUniform<number>;
  eco: T.IUniform<number>;
  roomLights: T.IUniform<T.Vector4>;
  division: T.IUniform<number>;
  inside: T.IUniform<number>;
}

export function campusUniforms(city: T.Texture, trees: T.Texture): CampusUniforms {
  return {
    city: { value: city }, trees: { value: trees }, contact: { value: null }, ambient: { value: null },
    day: { value: 0 }, time: { value: 0 }, pixels: { value: 900 }, selected: { value: -1 },
    eco: { value: 0 }, roomLights: { value: new T.Vector4(1, 1, 1, 1) }, division: { value: 0 }, inside: { value: 0 },
  };
}
