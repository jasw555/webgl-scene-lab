import { Color, MeshStandardMaterial, ShaderMaterial, type Material, type Mesh } from "three";

export type PartHighlightMode = "hover" | "selected";

export interface PartHighlight {
  set(objects: readonly Mesh[], mode: PartHighlightMode): void;
  clear(): void;
  dispose(): void;
}

/** 每个高亮器只激活一组网格。共享材质按原对象缓存副本，保留贴图、金属度和粗糙度。 */
export function createPartHighlight(): PartHighlight {
  const tint = new Color(0x53dfff);
  const originals = new Map<Mesh, Mesh["material"]>();
  const copies = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  const shaders = new Map<ShaderMaterial, ShaderMaterial>();
  let disposed = false;

  const clear = (): void => {
    for (const [object, material] of originals) object.material = material;
    originals.clear();
  };

  const set = (objects: readonly Mesh[], mode: PartHighlightMode): void => {
    if (disposed) return;
    clear();
    const highlight = (material: Material): Material => {
      // 自定义着色器显式声明 partHighlight 时只隔离高亮强度，时间与工况仍实时同步。
      if (material instanceof ShaderMaterial && material.uniforms.partHighlight) {
        let shader = shaders.get(material);
        if (!shader) {
          shader = material.clone();
          shader.uniforms = { ...material.uniforms, partHighlight: { value: 0 } };
          shaders.set(material, shader);
        }
        shader.uniforms.partHighlight.value = mode === "selected" ? 1 : .38;
        return shader;
      }
      if (!(material instanceof MeshStandardMaterial)) return material;
      let copy = copies.get(material);
      if (!copy) {
        copy = material.clone();
        // Three.js 克隆材质时会丢失自定义着色逻辑。高亮期间仍使用同一组工序参数。
        copy.onBeforeCompile = material.onBeforeCompile;
        copy.customProgramCacheKey = material.customProgramCacheKey;
        copies.set(material, copy);
      }
      copy.wireframe = material.wireframe;
      copy.color.copy(material.color);
      if (mode === "selected") copy.color.multiply(tint);
      copy.emissive.setHex(0x0dbdff);
      copy.emissiveIntensity = mode === "selected" ? 0.21 : 0.07;
      return copy;
    };

    for (const object of objects) {
      if (originals.has(object)) continue;
      const material = object.material;
      if (Array.isArray(material) && !material.some((item: Material): boolean => item instanceof MeshStandardMaterial ||
        (item instanceof ShaderMaterial && !!item.uniforms.partHighlight))) continue;
      const next = Array.isArray(material) ? material.map(highlight) : highlight(material);
      if (next === material) continue;
      originals.set(object, material);
      object.material = next;
    }
  };

  const dispose = (): void => {
    clear();
    for (const copy of copies.values()) copy.dispose();
    copies.clear();
    for (const shader of shaders.values()) shader.dispose();
    shaders.clear();
    disposed = true;
  };

  return { set, clear, dispose };
}
