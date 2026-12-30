# WebGL Scene Lab

[简体中文](README.md) | **English**

Explore 53 Three.js examples and 53 CesiumJS examples built with React and TypeScript. Open the [live demo](https://jasw555.github.io/webgl-scene-lab/) to take apart a wind turbine, follow a container through a port, or replay a typhoon over 24 hours.

The demo interface is in Chinese. Switch engines in the sidebar and browse by category, or paste a name from the **Sidebar label** column below into the search box. Each example has its own URL, so you can share it directly from the address bar.

## Run locally

Use Node.js 22.18 or later, pnpm 11, and a browser with WebGL 2 support. From the repository root, install the dependencies and start the development server.

```sh
pnpm install
pnpm dev
```

Open `http://localhost:5176/` in your browser. If Vite selects another port, use the URL printed in the terminal.

## Featured examples

### Three.js

| Example | Sidebar label | What to try |
| --- | --- | --- |
| [Wind turbine](https://jasw555.github.io/webgl-scene-lab/#/three/wind-turbine) | 风机拆解 | Open the nacelle and select the gearbox or generator to inspect it. |
| [Warehouse AGV](https://jasw555.github.io/webgl-scene-lab/#/three/warehouse-agv) | 仓储小车 | Follow the vehicle from the conveyor to the racks. Turn off automatic loading and unloading to handle cargo at each stop. |
| [Building floors](https://jasw555.github.io/webgl-scene-lab/#/three/building-floors) | 楼宇分层 | Select a building to spread its floors apart. Focus on one floor and click a room to toggle its lights. |
| [Solar farm inspection](https://jasw555.github.io/webgl-scene-lab/#/three/solar-patrol) | 光伏巡检 | Follow the drone, select a panel, and replay the scan in infrared to locate hot spots. |
| [Underground utilities](https://jasw555.github.io/webgl-scene-lab/#/three/subterra) | 地下管网 | Lift the city block to expose the pipes. Trace a branch downstream and inspect a pump station or storage tank. |
| [From rack to chip](https://jasw555.github.io/webgl-scene-lab/#/three/flux-core) | 机房到芯片 | Pick a rack, slide out a server, and lift the cooling plate to see coolant flow and temperature distribution. |
| [Robotic assembly line](https://jasw555.github.io/webgl-scene-lab/#/three/assembly-hall) | 机械臂工位 | Switch between seven camera views and scrub through door installation, welding, painting, final assembly, and inspection. |
| [Turbofan engine](https://jasw555.github.io/webgl-scene-lab/#/three/turbofan) | 涡扇发动机 | Cut away the casing and separate six sections. Adjust the throttle, watch both spools turn, and sample temperatures along the airflow path. |
| [Dam and spillway](https://jasw555.github.io/webgl-scene-lab/#/three/hydro-works) | 智能水利枢纽 | Change the reservoir level and open individual gates to see how the water surface and spillway discharge respond. |
| [Automated container terminal](https://jasw555.github.io/webgl-scene-lab/#/three/tideport) | 无人码头 | Track a container from the ship’s hold to the yard. Replay the handoffs between the quay crane, automated vehicle, and yard crane. |
| [Underground mine](https://jasw555.github.io/webgl-scene-lab/#/three/strata) | 智慧矿山 | Move and tilt the cutting plane to inspect rock layers. Switch ore seams and follow a mine cart through the tunnels. |
| [Factory](https://jasw555.github.io/webgl-scene-lab/#/three/factory) | 智慧工厂 | Switch between day, night, and white model views. Watch light sweep across the façades and select buildings or equipment for details. |
| [Solar tower and molten salt storage](https://jasw555.github.io/webgl-scene-lab/#/three/heliostat) | 塔式光热与熔盐储能 | Change the time of day to see the mirrors track the sun and focus light on the receiver. Follow heat through the molten salt pipes. |
| [International airport](https://jasw555.github.io/webgl-scene-lab/#/three/skyport) | 国际机场 | Watch takeoffs and landings from the control tower, then switch views to see jet bridges and ground vehicles at work. |
| [Suspension bridge](https://jasw555.github.io/webgl-scene-lab/#/three/span) | 跨海大桥 | Vary wind speed and traffic, compare deck vibration modes, and inspect forces at different points along the main cable. |
| [Crude oil distillation](https://jasw555.github.io/webgl-scene-lab/#/three/refinery) | 原油分馏塔 | Open a cutaway of the column to see bubbles and fluid flow. Change the crude type and feed rate to compare separation at each stage. |
| [Industrial CT](https://jasw555.github.io/webgl-scene-lab/#/three/tomogram) | 工业 CT | Rotate the cutting plane and move through the part one slice at a time to locate internal defects. |
| [Drone light show](https://jasw555.github.io/webgl-scene-lab/#/three/drone-ballet) | 无人机光影秀 | Watch the swarm change formations, turn on flight trails, and follow a single drone. |
| [Waste to energy](https://jasw555.github.io/webgl-scene-lab/#/three/waste-to-energy) | 垃圾焚烧发电工艺 | Follow the grab crane as it feeds the furnace. Select the boiler to trace steam to the turbine and flue gas through the cleaning system. |
| [Wind tunnel](https://jasw555.github.io/webgl-scene-lab/#/three/wind-tunnel) | 交互风洞 | Drag a cylinder, bridge pier, or ellipse into the flow. Adjust the inlet speed and switch between velocity, pressure, and vorticity. |
| [ID badge and lanyard](https://jasw555.github.io/webgl-scene-lab/#/three/lanyard) | 物理挂绳 | Drag and release the badge to see how it swings on the cord. Tap the badge to flip it over. |
| [Glass ring and spring-loaded grid](https://jasw555.github.io/webgl-scene-lab/#/three/glass-ring) | 玻璃环与弹性方阵 | Move across the ring to create ripples and push the blocks aside. Adjust dispersion and force, then drag to orbit the display. |
| [3D map of China](https://jasw555.github.io/webgl-scene-lab/#/map) | 三维地图 | Click a province to raise it, then select a city marker to see its device count. |
| [Apartment tour](https://jasw555.github.io/webgl-scene-lab/#/three/house-tour) | 全局看房 | Choose a room on the floor plan and watch the camera navigate around furniture on the way there. |

### CesiumJS

| Example | Sidebar label | What to try |
| --- | --- | --- |
| [Offshore wind farm](https://jasw555.github.io/webgl-scene-lab/#/cesium/offshore-wind) | 海上风场 | Select a turbine and trace its subsea cable to the substation. Open the nacelle in Three.js, inspect its parts, and return to the farm. |
| [Typhoon and wind layers](https://jasw555.github.io/webgl-scene-lab/#/cesium/wind-field) | 台风与分层风场 | Replay 24 hours of wind near the surface and at 850 and 500 hPa. Click the map to sample local wind speed and direction. |
| [Rail construction progress](https://jasw555.github.io/webgl-scene-lab/#/cesium/rail-progress) | 轨交施工进度对比 | Drag the timeline to watch the line take shape from piers to girders to track. Select a section to compare planned and simulated progress. |
| [Animated routes](https://jasw555.github.io/webgl-scene-lab/#/cesium/flylines) | 迁徙飞线 | Adjust speed and trail length for all five routes leaving Wuhan. |
| [Terrain profile](https://jasw555.github.io/webgl-scene-lab/#/cesium/terrain-profile) | 地形剖面 | Inspect sample points along a mountain transect and read distance and elevation from the chart. |

## Project structure

The [router](src/router/index.tsx) combines the [Three.js routes](src/router/threejs.tsx) and [CesiumJS routes](src/router/cesium.tsx). Each route loads its page’s `index.tsx` on demand. The home page opens `#/orbit-controls`, and `#/cesium` redirects to `#/cesium/globe`.

### Add an example

1. Create a directory under `src/pages/threejs/` or `src/pages/cesium/` named after the example ID. Keep the page, scene, state, and styles together. Define the name, description, category, and tags in a local `meta.ts`.
2. Register the page in the engine’s route file. Add its metadata to the [Three.js catalog](src/router/threejsCatalog.ts) or [CesiumJS catalog](src/router/cesiumCatalog.ts).
3. Run `pnpm test` to check that catalog entries, routes, and page directories match. The tests in `tests/` also cover geometry, interaction, and resource cleanup.

Examples link to one another through routes. Shared components, styles, and utilities live in `src/shared/components/`, `src/shared/styles/`, and `src/shared/utils/`. Keep page imports out of shared code.

### Three.js scenes

The [interaction guide](src/shared/threejs/effects/README.en.md) explains how the [wind turbine](src/pages/threejs/wind-turbine/) and [warehouse AGV](src/pages/threejs/warehouse-agv/) share picking, highlighting, camera focus, and popup positioning. Exploded views take a progress value from 0 to 1. Camera transitions take seconds and support `cancel()`. Call `dispose()` on highlights and flow paths when the scene unmounts. Canvas event and texture helpers live in `src/shared/threejs/`.

The [airport page](src/pages/threejs/skyport/index.tsx) coordinates flight selection, camera views, and playback. It uses [useScene](src/shared/threejs/lab/useScene.ts) for rendering and cleanup, and [model.ts](src/pages/threejs/skyport/model.ts) to create selectable objects. See the [industrial scene and asset licenses](public/licenses/industrial-scenes.txt).

The [shared styles](src/shared/styles/_chrome.scss) cover titles, object selection, camera views, and playback controls. The sidebar and scene panels share light and dark glass themes. A pale blue fill with dark blue text marks primary actions and the current camera view. A blue outline marks enabled options. Pages with many settings use a [collapsible panel](src/shared/components/ExampleOverlay.tsx).

| Scene source | Asset notices |
| --- | --- |
| [Solar farm inspection](src/pages/threejs/solar-patrol/) | [Solar farm license](public/licenses/solar-patrol.txt) |
| [Underground utilities](src/pages/threejs/subterra/) | [Underground utilities license](public/licenses/subterra.txt) |
| [From rack to chip](src/pages/threejs/flux-core/) | [Data center license](public/licenses/flux-core.txt) |
| [Turbofan engine](src/pages/threejs/turbofan/) | [Turbofan license](public/licenses/turbofan.txt) |

For an example of coordinated robot motion, see the [assembly line source](src/pages/threejs/assembly-hall/).

### CesiumJS scenes

Each page imports its own `setup.ts` and uses [useCesiumViewer](src/shared/cesium/useCesiumViewer.ts) to initialize, reset, and destroy the viewer. The page chooses its canvas, buttons, sliders, and popups. See the [CesiumJS effects guide](src/shared/cesium/effects/README.en.md) and the [offshore wind farm page](src/pages/cesium/offshore-wind/index.tsx).

Maps, panoramic photos, and building models live in `public/`. Run `node scripts/generateCesiumAssets.mjs` to regenerate the sample GLB and 3D Tiles entry files.

## Data and measurement limits

The default globe uses the Natural Earth II imagery bundled with CesiumJS and requires no access token. OpenStreetMap, NASA GIBS imagery, and GeoSolutions WFS make network requests only when you select their load controls. Local data supplies the mountains, city districts, and equipment readings.

The typhoon uses a locally generated wind grid that changes over time. The railway route and schedule are fictional. The wind tunnel uses a two-dimensional lattice Boltzmann simulation. Use its color scales for qualitative comparisons. These examples demonstrate rendering and interaction. Do not use them for weather forecasts, construction sign-off, or engineering calculations.

- **Distance** follows the WGS84 ellipsoid.
- **Area** uses a projection onto a local tangent plane. Use simple polygons with no crossing edges and a maximum span of 100 km between vertices.
- **Line of sight** samples the terrain at discrete intervals and can miss narrow obstacles between samples.

The CesiumJS categories draw on the [KQ WebGL catalog](https://support.kqgeo.com:18700/#/webgl/examples). The nighttime district in the digital twin example draws on [Digital City 2.0](https://support.kqgeo.com:18700/examples/webgl/9_0_1digitalCity2.html).

## Checks and deployment

| Command | Purpose |
| --- | --- |
| `pnpm lint` | Check the source with Oxlint. |
| `pnpm type-check` | Check TypeScript types. |
| `pnpm test` | Run the test suite. |
| `pnpm build` | Check types and build the site into `dist/`. |
| `pnpm preview` | Serve the production build locally. |

For static hosting, deploy the entire `dist/` directory. Keep `dist/cesium/` in place so the globe can load its imagery and web workers.
