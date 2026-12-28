import * as T from "three";

/** 释放场景自有资源。共享缓存或外部加载器持有的对象应先移出场景。 */
export function disposeScene(scene: T.Scene): void {
  const geometry = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), maps = new Set<T.Texture>();
  scene.traverse((item: T.Object3D): void => {
    if (item instanceof T.DirectionalLight) item.shadow.dispose();
    if (item instanceof T.InstancedMesh) item.dispose();
    if (!(item instanceof T.Mesh || item instanceof T.Line || item instanceof T.Points)) return;
    geometry.add(item.geometry);
    for (const m of Array.isArray(item.material) ? item.material : [item.material]) materials.add(m);
  });
  if (scene.background instanceof T.Texture) maps.add(scene.background);
  if (scene.environment) maps.add(scene.environment);
  for (const mat of materials) {
    for (const v of Object.values(mat)) if (v instanceof T.Texture) maps.add(v);
    if (mat instanceof T.ShaderMaterial) {
      for (const uniform of Object.values<T.IUniform>(mat.uniforms)) {
        if (uniform.value instanceof T.Texture && !uniform.value.isRenderTargetTexture) maps.add(uniform.value);
      }
    }
    mat.dispose();
  }
  for (const g of geometry) g.dispose();
  for (const tex of maps) tex.dispose();
}
