import {
  Appearance, BoundingSphere, ComponentDatatype, Geometry, GeometryAttribute, GeometryAttributes,
  GeometryInstance, GeometryPipeline, Material, Primitive, type Matrix4,
} from "cesium";

export type Point = [number, number, number];

// 机身、叶轮各自合批。轴向环截面之间共享顶点，让翼面法线连续，箱体棱边则独立着色。
export class Mesh {
  rotor = false;
  private vertices: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  private vertex(point: Point, color: number): void {
    this.vertices.push(...point);
    // 不透明材质借用顶点 alpha 存储局部高度，供海平面裁剪。旋转件始终高于水面。
    this.colors.push(color >> 16, (color >> 8) & 255, color & 255, this.rotor ? 255 : Math.round((point[2] + 32) * 2));
  }

  private quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, c, d, a);
  }

  sweep(rows: number, sides: number, point: (t: number, angle: number) => Point, tint: (t: number) => number): void {
    for (let i = 0; i <= rows; i++) {
      const first = this.vertices.length / 3;
      for (let j = 0; j < sides; j++) {
        this.vertex(point(i / rows, j * Math.PI * 2 / sides), tint(i / rows));
        if (i === 0) continue;
        const a = first + j;
        const b = first + (j + 1) % sides;
        this.quad(a - sides, b - sides, b, a);
      }
    }
  }

  post(x: number, y: number, bottom: number, top: number, radius: number, color: number, end = radius, sides = 12): void {
    this.sweep(1, sides, (t: number, angle: number): Point => {
      const r = t ? end : radius;
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r, t ? top : bottom];
    }, (): number => color);
    if (top - bottom < .2) return;
    const first = this.vertices.length / 3 - sides;
    for (let i = 1; i < sides - 1; i++) this.indices.push(first, first + i, first + i + 1);
  }

  box(x: number, y: number, z: number, width: number, depth: number, height: number, color: number, slope = 0): void {
    for (let axis = 0; axis < 3; axis++) {
      for (const normal of [-1, 1]) {
        const a = this.vertices.length / 3;
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const signs = [normal, u, v * normal];
          const dx = signs[(3 - axis) % 3] * width / 2;
          const dy = signs[(4 - axis) % 3] * depth / 2;
          const dz = signs[(5 - axis) % 3] * height / 2;
          this.vertex([x + dx, y + dy, z + dz + slope * dx], color);
        }
        this.quad(a, a + 1, a + 2, a + 3);
      }
    }
  }

  build(): Geometry {
    const attributes = new GeometryAttributes();
    attributes.position = new GeometryAttribute({
      componentDatatype: ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: new Float64Array(this.vertices),
    });
    attributes.color = new GeometryAttribute({
      componentDatatype: ComponentDatatype.UNSIGNED_BYTE, componentsPerAttribute: 4, normalize: true, values: new Uint8Array(this.colors),
    });
    return GeometryPipeline.computeNormal(new Geometry({
      attributes, indices: new Uint16Array(this.indices), boundingSphere: BoundingSphere.fromVertices(this.vertices),
    }));
  }
}

export function createPaint(): Appearance {
  return new Appearance({
    material: new Material({
      translucent: false,
      fabric: {
        type: "OffshorePaint",
        uniforms: { waterline: 0 },
        source: `vec4 paintSurface(vec3 paint, float height) {
          if (height < waterline) discard;
          return vec4(paint, 1.);
        }`,
      },
    }),
    translucent: false,
    renderState: { depthTest: { enabled: true } },
    vertexShaderSource: `
      in vec3 position3DHigh;
      in vec3 position3DLow;
      in vec3 normal;
      in vec4 color;
      in float batchId;
      out vec3 shading;
      out float heightAboveSea;
      void main() {
        vec4 p = czm_computePosition();
        vec3 eye = (czm_modelViewRelativeToEye * p).xyz;
        heightAboveSea = color.a * 127.5 - 32.;
        vec3 n = normalize(czm_normal * normal);
        vec3 l = czm_lightDirectionEC;
        float day = czm_lightColor.r;
        vec3 view = normalize(-eye);
        float edge = pow(max(0.,1. - abs(dot(view,n))), 3.);
        float fill = max(0.,dot(n, normalize(vec3(-.48,.54,.73))));
        float gloss = pow(max(0.,dot(n,normalize(view+vec3(.65,.46,.53)))),24.);
        vec3 ambient = mix(vec3(.22,.36,.56), vec3(.47,.57,.68),day);
        vec3 lit = ambient + max(dot(n,l),0.) * vec3(.54,.42,.3) + fill * .34;
        vec3 paint = color.rgb * lit + .23 * edge + .13 * gloss;
        float fog = smoothstep(160.,850.,length(eye)) * .53 * day;
        shading = mix(paint, mix(vec3(.02,.11,.18), vec3(.89,.81,.8),day), fog);
        gl_Position = czm_modelViewProjectionRelativeToEye * p;
      }`,
    fragmentShaderSource: `
      in vec3 shading;
      in float heightAboveSea;
      void main() {
        out_FragColor = paintSurface(shading, heightAboveSea);
      }`,
  });
}

export function model(appearance: Appearance, geometry: Geometry, modelMatrix: Matrix4, id: number): Primitive {
  return new Primitive({
    geometryInstances: new GeometryInstance({ geometry, id }), modelMatrix, appearance,
    asynchronous: false, compressVertices: false,
  });
}
