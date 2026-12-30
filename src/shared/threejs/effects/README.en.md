# Three.js interaction effects

[简体中文](README.md) | **English**

You can use each effect independently. Create each instance once when you initialize the scene. Import paths in the snippets are relative to this directory. For on-demand rendering, provide an `invalidate(): void` function that requests the next frame. If your render loop runs continuously, you can omit these requests.

## 1. Highlight parts on hover and selection

When the target changes, call `showPart` with all the meshes that make up the part and the highlight mode. Give selection priority over hover. Pass an empty array to clear the highlight when the pointer leaves or the user clears the selection. Highlighting an `InstancedMesh` affects every instance in the batch.

```ts
import type { Mesh } from "three";
import { createPartHighlight, type PartHighlightMode } from "./partHighlight";

const highlight = createPartHighlight();

function showPart(meshes: readonly Mesh[], mode: PartHighlightMode): void {
  if (meshes.length) highlight.set(meshes, mode);
  else highlight.clear();
  invalidate();
}
```

For example, call `showPart([housing, bolts], "selected")` on click, where both `housing` and `bolts` are meshes. The highlighter supports `MeshStandardMaterial` and its subclasses.

For a custom shader, declare a float uniform named `partHighlight` and use it to blend in the highlight color in the fragment shader. Use `0` for the default state. The highlighter sets the value to `0.38` on hover and `1` on selection. All other uniforms remain shared with the original material. See the [turbofan alloy material](../../../pages/threejs/turbofan/alloy.ts).

On unmount, call `highlight.dispose()` to restore the original materials and release the copies before the scene disposes of the model.

## 2. Anchor a popup to a stationary or moving object

Start with a camera (`camera`), a canvas (`canvas`), and a popup element (`popup`). Place the canvas and popup in the same relatively positioned container. Use absolute positioning to place the popup at the container’s top left. Attach an `Object3D` anchor to a piece of equipment or a moving vehicle. Its local position determines where the popup points.

```ts
import type { Object3D } from "three";
import { createAnchorProjector } from "./projectAnchor";

const project = createAnchorProjector();

function placePopup(anchor: Object3D | null): void {
  if (!anchor) {
    popup.hidden = true;
    return;
  }
  camera.updateMatrixWorld();
  const { x, y, visible } = project(anchor, camera, canvas.clientWidth, canvas.clientHeight);
  popup.hidden = !visible;
  if (visible) popup.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
}
```

Call `placePopup(selectedAnchor)` each frame after updating the target and camera. Request a redraw when the selection, camera, or canvas size changes. Keep rendering while the vehicle moves. The projector returns CSS pixel coordinates. The `visible` flag checks only whether the anchor is inside the view frustum. It does not account for occlusion.

Pass `null` to close the popup. The host removes the popup on unmount. The projector needs no manual cleanup.

## 3. Focus on a part and let the user interrupt by dragging or zooming

Use the scene’s `camera` and its `OrbitControls` instance, `controls`. Call `focusOn(node)` when the user selects a target. Before rendering each frame, call `updateCamera(deltaSeconds)` with the elapsed time in seconds.

```ts
import { Vector3, type Object3D } from "three";
import { createCameraFocus } from "./cameraFocus";

const focus = createCameraFocus(camera.position, controls.target);
let remaining = 0;

function focusOn(node: Object3D): void {
  const target = node.getWorldPosition(new Vector3());
  remaining = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.65;
  focus.moveTo(new Vector3(4, 2, 6).add(target), target, remaining);
  invalidate();
}

function updateCamera(deltaSeconds: number): void {
  focus.update(deltaSeconds);
  controls.update(deltaSeconds);
  remaining = Math.max(0, remaining - deltaSeconds);
  if (remaining > 0) invalidate();
}

function interrupt(): void {
  remaining = 0;
  focus.cancel();
}

controls.addEventListener("start", interrupt);
controls.addEventListener("change", invalidate);

function disposeFocus(): void {
  interrupt();
  controls.removeEventListener("start", interrupt);
  controls.removeEventListener("change", invalidate);
}
```

Adjust the camera offset `(4, 2, 6)` to suit the model’s size. Disable auto-rotation during the transition. Call `disposeFocus()` on unmount. The scene that created the controls is responsible for disposing of them.

## 4. Move parts along a specified direction in an exploded view

Call [createExplodedView](explodedView.ts) after assembling the model. Specify each part’s offset in its parent’s local coordinate system. The effect calculates positions. The page controls playback speed, pausing, and resetting. See the [wind turbine example](../../../pages/threejs/wind-turbine/createTurbine.ts).

```ts
import { Vector3, type Object3D } from "three";
import { createExplodedView, type ExplodedView } from "./explodedView";

function prepareCover(cover: Object3D): ExplodedView {
  return createExplodedView([{ object: cover, offset: new Vector3(0, 2, 0) }]);
}
```

Call `setProgress(0.5)` on the returned instance to move the cover halfway up. Call `reset()` on the same instance to restore the assembled position. If the canvas renders on demand, request a frame after changing the position.

## 5. Animate flow along paths and pipes

- [createFlowPath](flowPath.ts) takes an array of vectors ordered in the direction of flow. Add the returned `mesh` to its parent. In the render loop, call `update(dt, active, running, reduced, progress)` with `dt` in seconds. To synchronize the flow with an exploded view, pass a second path with the same number of points to `createFlowPath` and use `progress` to interpolate between the paths. The return value of `update` indicates whether a fade needs another frame. Keep requesting frames while the flow is moving, even after the fade ends. Remove the mesh and call `dispose()` when finished.
- [createPipeFlow](pipeFlow.ts) takes a parent, an array of paths, and a style. It merges the pipe segments and adds the resulting mesh to the parent. Set `interval` to space repetitions in world units or `loops` to specify the number of repetitions along each pipe. Call `seek(distance, gain, enabled, accent)` to control travel distance, brightness, flow, and emphasis. Dispose of the geometry and material of `tube` when tearing down the parent scene. See the [underground pipe network](../../../pages/threejs/subterra/) and [server cooling system](../../../pages/threejs/flux-core/).

## 6. Picking, rendering, and cleanup

| Module | How to use it | Cleanup |
| --- | --- | --- |
| [bindPicking](meshPicking.ts) | Supply the canvas, camera, pickable meshes, a map from meshes to object IDs, and selection and hover callbacks. Batched objects can provide a custom hit test that returns `null` on a miss. | Call the returned function to remove the event listeners. |
| [lens](lens.ts) | Use the scene’s renderer. Call `tune` to adjust exposure, bloom, and contact shadows, `resize()` after the canvas size changes, and `render` each frame. | Call `dispose()`. |
| [lightField](lightField.ts), [treeAtlas](treeAtlas.ts), [fabric](fabric.ts) | Generate environment reflections, a vegetation texture atlas, and batched geometry as needed during scene setup. Keep model parts, positions, and domain-specific names in the example. | Release the textures, materials, and geometry owned by the example. |
| [useSceneDisposal](useSceneDisposal.ts) | On a React Three Fiber page, register cleanup for controls and other resources that need to be released before the canvas leaves the DOM. | Call the cleanup function returned at registration. The page can share this function with its unmount handler. |
| [disposeScene](disposeScene.ts) | Stop the render loop, remove event listeners, and detach objects held in external caches before disposal. | Release only resources owned by this scene. The renderer’s creator disposes of the renderer. |

The [airport example](../../../pages/threejs/skyport/index.tsx) combines object selection, camera controls, a timeline, playback, and popups. When using [useScene](../lab/useScene.ts), keep the options object stable across renders. Update parameters in the page’s event handlers and let the render loop handle continuous motion. Use the model’s own `dispose` method to release additional render targets and remove external event listeners.
