# CesiumJS effects and interactions

[简体中文](README.md) | **English**

Each example has a `setup.ts` module that accepts a Cesium `Viewer` and returns a session with actions, adjustable parameters, and a cleanup function. The page chooses which controls to display and manages its own state. You can also use these effects with an existing `Viewer`.

## Focus the camera and clean up the scene

```ts
import type { Viewer } from "cesium";
import { focus } from "./camera";
import { createDistrict } from "./district";
import { removeEntities } from "./entities";
import type { ExampleSession } from "../types";

export function setup(viewer: Viewer): ExampleSession {
  const { center, entities } = createDistrict(viewer);
  return {
    actions: [{ label: "Focus on district", run: (): void => focus(viewer, 0, center, 1200) }],
    dispose: (): void => removeEntities(viewer, entities),
  };
}
```

Pass heading and pitch to [focus](camera.ts) in radians and range in meters. Once the camera is in position, `focus` releases the local reference frame so the user can rotate and zoom freely. Call `globeView(viewer)` to return to a global view.

## Use individual effects

| Effect | Setup and cleanup | Examples |
| --- | --- | --- |
| [Polyline trails](trail.ts) | `createTrail(color)` returns a material and its uniforms. Assign the material to the polyline and update `head`, `tailLength`, and `intensity` each frame. Stop advancing the trail while paused. On exit, remove the frame listener and release the primitive that owns the material. | [Migration routes](../../../pages/cesium/flylines/setup.ts) |
| [Drawing](sketch.ts) | `createSketch` manages vertices and previews. `attachSketchInput` binds mouse events. The page decides how to handle clicks and finish a drawing. Destroy the event handler before calling `sketch.dispose()`. | [Drawing](../../../pages/cesium/drawing/setup.ts) |
| [Measurement](measurement.ts) | `measure` handles vertex placement, undo, and cleanup. Pass `"line"` or `"polygon"` and a function that calculates the result. Let the page manage the returned session. | [Distance](../../../pages/cesium/distance/setup.ts) · [Area](../../../pages/cesium/area/setup.ts) |
| [Terrain](terrain.ts) | `configureTerrain(viewer)` returns a sampling `provider` and a `dispose` function. After asynchronous sampling, check that the viewer is still active before using the results. Call `dispose()` on failure, cancellation, or exit. | [Terrain profile](../../../pages/cesium/terrain-profile/setup.ts) |
| [Online imagery](onlineImagery.ts) | `openImagery` takes an imagery source from the page and returns a session. Keep the session’s cleanup function and call it on exit so pending requests can no longer update the imagery layers. | [WMS](../../../pages/cesium/wms/setup.ts) · [WMTS](../../../pages/cesium/wmts/setup.ts) |

When the page unmounts or resets, [useCesiumViewer](../useCesiumViewer.ts) disposes of the session before destroying the Cesium `Viewer`. The hook’s `viewer.run` method automatically requests a frame after a page interaction. If a custom frame listener or an asynchronous operation changes the scene, call `viewer.scene.requestRender()` on the Cesium `Viewer` as needed.

See [imagery comparison](../../../pages/cesium/split/index.tsx) for an example of local state and [offshore wind farm](../../../pages/cesium/offshore-wind/index.tsx) for a custom popup.
