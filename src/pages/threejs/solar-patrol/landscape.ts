/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { ROW_GAP } from './mission.ts';

export function plantMargins(scene: T.Object3D, texture: T.Texture): void {
  let seed = 17371;
  const rnd = (): number => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  plantTrees(scene, texture, rnd);
  plantGrass(scene, rnd);
}

function plantTrees(scene: T.Object3D, texture: T.Texture, rnd: () => number): void {
  texture.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  const material = new T.MeshBasicMaterial({
    map: texture,
    side: T.DoubleSide,
    alphaTest: 0.32,
    color: 0xd2caa4,
  });
  // 图集横向排列三种树冠，每个实例只采样对应的三分之一区域。
  material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms): void => {
    shader.vertexShader =
      'attribute float species;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv.x=(species+vMapUv.x)/3.;',
      );
  };
  const poses: [number, number, number][] = [];
  const object = new T.Object3D();
  for (let i = 0; i < 385; i++) {
    const x = (rnd() - 0.5) * 208,
      z = -66 - rnd() * 37 + 4 * Math.sin(x * 0.073);
    const h = 1.6 + rnd() ** 1.6 * 7;
    poses.push([x, z, h]);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 105; i++)
      poses.push([side * (69 + rnd() * 23), -62 + rnd() * 95, 1.6 + rnd() * 4]);
  const trees = new T.InstancedMesh(geo, material, poses.length);
  const species = new Float32Array(poses.length);
  for (const [i, [x, z, h]] of poses.entries()) {
    object.position.set(x, -0.15, z);
    object.scale.set(h * (0.53 + rnd() * 0.18), h, 1);
    object.rotation.y = 0.24 + rnd() * 0.6;
    object.updateMatrix();
    trees.setMatrixAt(i, object.matrix);
    species[i] = Math.floor(rnd() * 3);
  }
  geo.setAttribute('species', new T.InstancedBufferAttribute(species, 1));
  scene.add(trees);
}

// 场外草丛较高，场内只在碎石检修道之间的缝隙里保留矮草。
function plantGrass(scene: T.Object3D, rnd: () => number): void {
  const verts: number[] = [];
  const colors: number[] = [];
  const shade = new T.Color();
  for (let i = 0; i < 4300; i++) {
    const x = (rnd() - 0.5) * 150,
      z = 12 - rnd() * 76;
    const outside = Math.abs(x) > 63 || z < -59 || z > 5;
    if (!outside && (Math.abs(Math.sin((z * Math.PI) / ROW_GAP)) < 0.85 || rnd() > 0.42)) continue;
    const radius = (outside ? 0.17 : 0.072) * (0.35 + rnd()),
      height = radius * (1.5 + rnd() * 1.8);
    for (let j = 0; j < 12; j++) {
      const a = rnd() * Math.PI * 2,
        s = Math.sin(a),
        c = Math.cos(a),
        r = radius * rnd(),
        w = 0.009 + r * 0.12;
      const px = x + s * r,
        pz = z + c * r;
      verts.push(
        px - c * w,
        0,
        pz + s * w,
        px + c * w,
        0,
        pz - s * w,
        px + s * r * 0.7,
        height * (0.45 + rnd()),
        pz + c * r * 0.7,
      );
      shade.setHSL(0.126 + rnd() * 0.07, 0.17 + rnd() * 0.21, 0.17 + rnd() * 0.13);
      for (let k = 0; k < 3; k++)
        colors.push(shade.r * (k === 2 ? 1.5 : 0.74), shade.g * (k === 2 ? 1.48 : 0.75), shade.b);
    }
  }
  const grass = new T.BufferGeometry();
  grass.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  grass.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  grass.computeVertexNormals();
  const tussocks = new T.Mesh(
    grass,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  tussocks.receiveShadow = true;
  scene.add(tussocks);
}
