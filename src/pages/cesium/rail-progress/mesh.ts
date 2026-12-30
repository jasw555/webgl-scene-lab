import {
  Appearance, BoundingSphere, ComponentDatatype, Geometry, GeometryAttribute, GeometryAttributes,
  GeometryInstance, Material, Primitive, type Matrix4,
} from "cesium";
import type { Milestone } from "./schedule";

type Position = [number, number, number];

// 顶点按局部东、北、天坐标生成，立面的明暗烘焙到顶点。工序日期随构件写入，无须拖动工期时重造场景。
export class Mesh {
  private points: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private days: number[] = [];
  private dates: Milestone = { plan: 0, actual: 0 };

  schedule(dates: Milestone): void { this.dates = dates; }

  private face(vertices: Position[], color: number, light: number): void {
    const i = this.points.length / 3;
    const shade = (v: number): number => Math.min(255, Math.round((v & 255) * light));
    const r = shade(color >> 16), g = shade(color >> 8), b = shade(color);
    for (const v of vertices) {
      this.points.push(...v);
      this.colors.push(r, g, b, 255);
      this.days.push(this.dates.plan, this.dates.actual);
    }
    for (let j = 2; j < vertices.length; j++) this.indices.push(i, i + j - 1, i + j);
  }

  // 从多边形底面拉伸出有方向光的棱柱。收分用于桥墩帽梁、树冠和站房屋面。
  private extrude(base: Position[], height: number, color: number, taper = 1): void {
    const cx = base.reduce((a: number, v: Position): number => a + v[0], 0) / base.length;
    const cy = base.reduce((a: number, v: Position): number => a + v[1], 0) / base.length;
    const top = base.map(([x, y, z]: Position): Position => [cx + (x - cx) * taper, cy + (y - cy) * taper, z + height]);
    this.face(top, color, 1);
    this.face(base, color, .46);
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length;
      const dx = base[j][0] - base[i][0], dy = base[j][1] - base[i][1];
      const light = .69 - .21 * (dy - .55 * dx) / Math.hypot(dx, dy);
      this.face([base[i], base[j], top[j], top[i]], color, light);
    }
  }

  box(x: number, y: number, z: number, w: number, d: number, h: number, color: number, angle = 0, taper = 1): void {
    const c = Math.cos(angle), s = Math.sin(angle);
    const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]: number[]): Position =>
      [x + (w * i * c - d * j * s) / 2, y + (w * i * s + d * j * c) / 2, z]);
    this.extrude(base, h, color, taper);
  }

  post(x: number, y: number, z: number, r: number, h: number, color: number, taper = 1): void {
    const base = Array.from({ length: 8 }, (_: unknown, i: number): Position =>
      [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4), z]);
    this.extrude(base, h, color, taper);
  }

  instance(id: number): GeometryInstance {
    const attributes = new GeometryAttributes();
    attributes.position = new GeometryAttribute({
      componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: new Float64Array(this.points),
    });
    attributes.color = new GeometryAttribute({
      componentDatatype: ComponentDatatype.UNSIGNED_BYTE, componentsPerAttribute: 4, normalize: true, values: new Uint8Array(this.colors),
    });
    attributes.st = new GeometryAttribute({
      componentDatatype: ComponentDatatype.FLOAT, componentsPerAttribute: 2, values: new Float32Array(this.days),
    });
    const indices = this.points.length / 3 > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices);
    const geometry = new Geometry({ attributes, indices, boundingSphere: BoundingSphere.fromVertices(this.points) });
    return new GeometryInstance({ geometry, id });
  }
}

export function createRailModel(instances: GeometryInstance[], modelMatrix: Matrix4, material: Material): Primitive {
  const appearance = new Appearance({
    material, translucent: false,
    renderState: { depthTest: { enabled: true } },
    vertexShaderSource: `
      in vec3 position3DHigh;
      in vec3 position3DLow;
      in vec4 color;
      in vec2 st;
      in float batchId;
      out vec3 paint;
      out vec2 schedule;
      out float fade;
      void main() {
        vec4 p = czm_computePosition();
        vec3 view = (czm_modelViewRelativeToEye * p).xyz;
        fade = smoothstep(350., 1500., length(view));
        paint = color.rgb;
        schedule = st;
        gl_Position = czm_modelViewProjectionRelativeToEye * p;
      }
    `,
    fragmentShaderSource: `
      in vec3 paint;
      in vec2 schedule;
      in float fade;
      void main() {
        vec3 color = railColor(paint, schedule);
        out_FragColor = vec4(mix(color, vec3(.23,.35,.47), fade * .53), 1.);
      }
    `,
  });
  return new Primitive({ geometryInstances: instances, modelMatrix, appearance, asynchronous: false, compressVertices: false });
}

export function railMaterial(): Material {
  return new Material({
    translucent: false,
    fabric: {
      type: "RailSchedule",
      uniforms: { workDay: 0, picture: 0 },
      source: `
        vec3 railColor(vec3 original, vec2 schedule) {
          bool planned = workDay + .1 >= schedule.x;
          bool built = workDay + .1 >= schedule.y;
          if (picture < .5 && !built || picture > .5 && picture < 1.5 && !planned) discard;
          if (picture > 1.5 && !built) {
            if (!planned || mod(gl_FragCoord.x + gl_FragCoord.y, 9.) < 3.) discard;
            return vec3(1.,.53,.085) * (.63 + .55 * original.r);
          }
          if (picture > 1.5 && !planned && built) return vec3(.23,.98,.77);
          return original;
        }
      `,
    },
  });
}
