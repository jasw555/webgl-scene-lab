import { WebMapServiceImageryProvider } from "cesium";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { credit, LAYER, openImagery } from "@/shared/cesium/effects/onlineImagery";

const WMS_URL = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const WMS_PROBE = `${WMS_URL}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${LAYER}&STYLES=&FORMAT=image/jpeg&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=512&HEIGHT=256`;

/** 图层、矩阵集与地址依据 NASA GIBS 公开 GetCapabilities（2026-09-09 核实）。 */
export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  return openImagery(viewer, report, {
    protocol: "WMS", probe: WMS_PROBE, description: "WMS 1.1.1，EPSG:4326。",
    createProvider: (): WebMapServiceImageryProvider => new WebMapServiceImageryProvider({
      url: WMS_URL, layers: LAYER, parameters: { format: "image/jpeg", transparent: false, version: "1.1.1" },
      srs: "EPSG:4326", maximumLevel: 7, enablePickFeatures: false, credit,
    }),
  });
}
