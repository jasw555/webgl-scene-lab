import { WebMapTileServiceImageryProvider, WebMercatorTilingScheme } from "cesium";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { credit, LAYER, openImagery } from "@/shared/cesium/effects/onlineImagery";

const WMTS_ROOT = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${LAYER}/default/GoogleMapsCompatible_Level8`;

/** 图层、矩阵集与地址依据 NASA GIBS 公开 GetCapabilities（2026-09-09 核实）。 */
export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  return openImagery(viewer, report, {
    protocol: "WMTS", probe: `${WMTS_ROOT}/0/0/0.jpeg`, description: "EPSG:3857，瓦片级别 0–8。",
    createProvider: (): WebMapTileServiceImageryProvider => new WebMapTileServiceImageryProvider({
      url: `${WMTS_ROOT}/{TileMatrix}/{TileRow}/{TileCol}.jpeg`,
      layer: LAYER, style: "default", format: "image/jpeg", tileMatrixSetID: "GoogleMapsCompatible_Level8",
      tilingScheme: new WebMercatorTilingScheme(), tileWidth: 256, tileHeight: 256, maximumLevel: 8, credit,
    }),
  });
}
