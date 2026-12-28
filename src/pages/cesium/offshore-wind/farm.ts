import {
  BoxGeometry, Cartesian3, Color, DirectionalLight, GeometryInstance, Material, MaterialAppearance,
  Matrix3, Matrix4, PointPrimitiveCollection, Primitive, PrimitiveCollection, ScreenSpaceEventType, type Viewer,
} from "cesium";
import { direction, frame, inverse, world } from "./frame";
import { station, units } from "./layout";
import { createRotor, createStation, createTower } from "./models";
import { createPaint, model } from "./mesh";
import { createRoutes } from "./routes";
import oceanSource from "./ocean.glsl?raw";
import type { FarmState } from "./state";

interface Farm {
  update(state: FarmState): void;
  tick(seconds: number): void;
  dispose(): void;
}

function createOcean(root: PrimitiveCollection): Material {
  const material = new Material({
    translucent: false,
    fabric: {
      type: "OffshoreSea", source: oceanSource,
      uniforms: { cameraLocal: new Cartesian3(), clockTime: 0, nightMix: 0, seabed: 0 },
    },
  });
  const geometry = BoxGeometry.fromDimensions({
    dimensions: new Cartesian3(48_000, 48_000, 48_000),
    vertexFormat: MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat,
  });
  root.add(new Primitive({
    geometryInstances: new GeometryInstance({ geometry }), modelMatrix: frame, allowPicking: false,
    appearance: new MaterialAppearance({ material, flat: true, faceForward: true, translucent: false }),
    asynchronous: false,
  }));
  return material;
}

export function createFarm(viewer: Viewer): Farm {
  const { scene, camera } = viewer;
  const root = new PrimitiveCollection();
  scene.primitives.add(root);
  scene.globe.show = false;
  if (scene.skyBox) scene.skyBox.show = false;
  if (scene.skyAtmosphere) scene.skyAtmosphere.show = false;
  if (scene.sun) scene.sun.show = false;
  if (scene.moon) scene.moon.show = false;
  scene.fog.enabled = false;
  scene.screenSpaceCameraController.enableInputs = false;
  // 当前 Viewer 由本路由独占，避免默认实体选择再次读取拾取缓冲。
  viewer.screenSpaceEventHandler.removeInputAction(ScreenSpaceEventType.LEFT_CLICK);
  viewer.screenSpaceEventHandler.removeInputAction(ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  const light = new DirectionalLight({ direction: direction(.38, -.925, -.24) });
  scene.light = light;
  const water = createOcean(root);
  const routes = createRoutes(root);
  const lights = new PointPrimitiveCollection();
  root.add(lights);
  const paint = createPaint();
  const tower = createTower();
  const rotor = createRotor();
  const yaw = Matrix3.fromRotationZ(17 * Math.PI / 180);
  const platform = Matrix4.multiplyByTranslation(frame, new Cartesian3(station.x, station.y, 0), new Matrix4());
  root.add(model(paint, createStation(), platform, 0));
  const blades = units.map(({ x, y, id }) => {
    const base = Matrix4.multiplyByTranslation(frame, new Cartesian3(x, y, 0), new Matrix4());
    Matrix4.multiplyByMatrix3(base, yaw, base);
    root.add(model(paint, tower, base, id));
    const hub = Matrix4.multiplyByTranslation(base, new Cartesian3(0, -3.75, 55.98), new Matrix4());
    const spinner = model(paint, rotor, Matrix4.clone(hub), id);
    root.add(spinner);
    lights.add({ id, position: world(x, y, 60), pixelSize: 4, color: Color.fromCssColorString("#ff624b") });
    return { hub, spinner, phase: id === 3 ? .27 : id * 1.21, rate: .75 + (id % 5) * .034 };
  });
  const rotation = new Matrix3();
  const eye = new Cartesian3();
  const removeFrame = scene.preRender.addEventListener((): void => {
    water.uniforms.cameraLocal = Matrix4.multiplyByPoint(inverse, camera.positionWC, eye);
  });

  function update(state: FarmState): void {
    const grid = state.view === "grid";
    routes.show(grid ? state.selected ?? state.unit : state.selected, grid, state.flow);
    water.uniforms.nightMix = Number(state.night);
    water.uniforms.seabed = Number(grid);
    lights.show = state.night;
    light.color = state.night && !grid ? new Color(.1, .38, .65) : Color.WHITE;
    paint.material.uniforms.waterline = grid ? -30 : 0;
  }

  function tick(seconds: number): void {
    water.uniforms.clockTime = seconds;
    routes.tick(seconds);
    for (const { hub, spinner, phase, rate } of blades) {
      Matrix3.fromRotationY(phase + rate * seconds, rotation);
      Matrix4.multiplyByMatrix3(hub, rotation, spinner.modelMatrix);
    }
  }

  function dispose(): void {
    removeFrame();
    if (!water.isDestroyed()) water.destroy();
    if (!paint.material.isDestroyed()) paint.material.destroy();
    if (!viewer.isDestroyed()) scene.primitives.remove(root);
  }
  return { tick, update, dispose };
}
