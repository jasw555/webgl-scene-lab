import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { THREE_EXAMPLES } from "../src/router/threejsCatalog.ts";
import { CESIUM_EXAMPLES } from "../src/router/cesiumCatalog.ts";

const DATA_EXAMPLE_IDS = ["wms", "wmts", "czml", "kml", "clustering", "thematic", "primitives", "wfs", "geojson-export", "image-overlay", "coordinates", "camera-tour"];
const ANALYSIS_EXAMPLE_IDS = ["terrain-profile", "terrain-clamp", "sightline", "buffer", "shadows", "weather", "tiles-clipping", "satellite", "sensors", "water", "underground", "atmosphere"];

const LEGACY_THREE_IDS = ["orbit-controls", "map", "panorama", "vr-house", "postprocessing", "instancing", "physics", "shader"];
const LEGACY_CESIUM_IDS = [
  "globe", "imagery", "grid", "terrain", "geojson", "tiles3d", "points", "polylines", "polygons", "volumes", "model", "camera", "scene-mode",
  "picking", "split", "flylines", "digital-twin", "flight", "heatmap", "bars", "pulse", "distance", "area", "clipping", "flooding", "drawing",
];

function sorted(values: readonly string[]): string[] { return [...values].sort(); }

test("双引擎目录数量正确且标识、最终路径唯一", (): void => {
  assert.equal(THREE_EXAMPLES.length, 53);
  assert.equal(CESIUM_EXAMPLES.length, 53);
  assert.equal(new Set(THREE_EXAMPLES.map((example) => example.id)).size, 53);
  assert.equal(new Set(CESIUM_EXAMPLES.map((example) => example.id)).size, 53);
  const paths = [...THREE_EXAMPLES.map((example) => example.path), ...CESIUM_EXAMPLES.map((example) => `/cesium/${example.id}`)];
  assert.equal(new Set(paths).size, 106);
  for (const example of [...THREE_EXAMPLES, ...CESIUM_EXAMPLES]) {
    assert.match(example.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(example.name.trim() && example.description.trim() && example.category.trim());
    assert.ok(example.tags.length > 0 && example.tags.every((tag: string): boolean => tag.trim().length > 0));
  }
});

test("原有八个 Three.js 路径与二十六个 Cesium 示例保持可查", (): void => {
  for (const id of LEGACY_THREE_IDS) assert.equal(THREE_EXAMPLES.find((item) => item.id === id)?.path, `/${id}`);
  for (const id of LEGACY_CESIUM_IDS) assert.equal(CESIUM_EXAMPLES.find((item) => item.id === id)?.id, id);
});

test("三维示例目录与每个引擎的独立入口一一对应", (): void => {
  for (const [engine, catalog] of [
    ["threejs", THREE_EXAMPLES],
    ["cesium", CESIUM_EXAMPLES],
  ] as const) {
    const root = new URL(`../src/pages/${engine}/`, import.meta.url);
    const folders = readdirSync(root, { withFileTypes: true }).filter((item) => item.isDirectory());
    assert.deepEqual(sorted(folders.map((item) => item.name)), sorted(catalog.map((example) => example.id)));
    for (const { id } of catalog) {
      assert.ok(existsSync(new URL(`${id}/index.tsx`, root)), `${engine}/${id}/index.tsx`);
    }
  }
});

// 只解析路由声明，避免在 Node 测试环境中初始化画布、触发懒加载。
function readPageRoutes(engine: string): Map<string, string> {
  const url = new URL(`../src/router/${engine}.tsx`, import.meta.url);
  const source = ts.createSourceFile(url.pathname, readFileSync(url, "utf8"), ts.ScriptTarget.Latest, true);
  const list = source.statements.filter(ts.isVariableStatement)
    .flatMap((statement: ts.VariableStatement) => [...statement.declarationList.declarations])
    .find((item: ts.VariableDeclaration) => item.name.getText() === `${engine}Routes`)?.initializer;
  assert.ok(list && ts.isArrayLiteralExpression(list), `缺少显式路由表 ${engine}Routes`);

  const routes = new Map<string, string>();
  for (const route of list.elements) {
    assert.ok(ts.isObjectLiteralExpression(route), route.getText());
    const fields = route.properties.filter(ts.isPropertyAssignment);
    const field = (key: string): ts.Expression | undefined =>
      fields.find((item: ts.PropertyAssignment) => item.name.getText() === key)?.initializer;
    const path = field("path");
    const component = field("Component");
    assert.ok(path && ts.isStringLiteral(path), route.getText());
    assert.ok(component && ts.isCallExpression(component) && component.expression.getText() === "lazy", path.text);
    const [loader] = component.arguments;
    assert.ok(loader && ts.isArrowFunction(loader) && ts.isCallExpression(loader.body), path.text);
    const [target] = loader.body.arguments;
    assert.ok(loader.body.expression.kind === ts.SyntaxKind.ImportKeyword && target && ts.isStringLiteral(target), path.text);
    assert.ok(!routes.has(path.text), `重复路由 ${path.text}`);
    routes.set(path.text, target.text);
  }
  return routes;
}

test("两套显式路由与目录地址、独立懒加载页面一一对应", (): void => {
  const three = readPageRoutes("threejs");
  const cesium = readPageRoutes("cesium");
  assert.equal(three.size, THREE_EXAMPLES.length);
  assert.equal(cesium.size, CESIUM_EXAMPLES.length);
  for (const { id, path } of THREE_EXAMPLES) {
    assert.equal(three.get(path.slice(1)), `@/pages/threejs/${id}`, path);
  }
  for (const { id } of CESIUM_EXAMPLES) {
    assert.equal(cesium.get(`cesium/${id}`), `@/pages/cesium/${id}`, id);
  }
});

function exampleFolder(file: string): string | undefined {
  return file.match(/^pages\/(?:threejs|cesium)\/[a-z][a-z0-9-]*(?=\/|$)/)?.[0];
}

// 包含静态导入、重新导出、字符串形式的动态导入，以及样式模块依赖。
function dependencies(file: string, source: string): string[] {
  const imports = file.endsWith(".scss") || file.endsWith(".css")
    ? [...source.matchAll(/@(?:use|forward|import)\s+["']([^"']+)["']/g)].map((match) => match[1])
    : ts.preProcessFile(source, true, true).importedFiles.map((item) => item.fileName);
  const result: string[] = [];
  for (const specifier of imports) {
    const path = specifier.split(/[?#]/, 1)[0];
    if (path.startsWith("@/")) result.push(posix.normalize(path.slice(2)));
    else if (path.startsWith("/src/")) result.push(posix.normalize(path.slice(5)));
    else if (path.startsWith(".")) result.push(posix.join(posix.dirname(file), path));
  }
  return result;
}

test("示例彼此独立，公共模块和页面不依赖应用路由表", (): void => {
  const src = fileURLToPath(new URL("../src/", import.meta.url));
  const violations: string[] = [];
  for (const name of readdirSync(src, { recursive: true, encoding: "utf8" })) {
    const file = name.replaceAll("\\", "/");
    if (!/\.(?:[mc]?[jt]sx?|s?css)$/.test(file)) continue;
    const owner = exampleFolder(file);
    const shared = file.startsWith("shared/");
    if (!owner && !shared) continue;
    const source = readFileSync(join(src, file), "utf8");
    if (shared && file.endsWith(".scss")) assert.doesNotMatch(source, /\[data-(?:example|lab)\s*=/, file);
    for (const target of dependencies(file, source)) {
      assert.doesNotMatch(target, /^router(?:\/|$)/, `${file} → ${target}`);
      const other = exampleFolder(target);
      if ((owner && other && other !== owner) || (shared && (target === "pages" || target.startsWith("pages/")))) {
        violations.push(`${file} → ${target}`);
      }
    }
  }
  assert.deepEqual(violations, [], "请将跨示例复用的逻辑提取到 src/shared/\n" + violations.join("\n"));
});

test("Three.js 保留八个根路径，其余示例按标识访问，实战场景位于目录开头", (): void => {
  for (const example of THREE_EXAMPLES) {
    const prefix = LEGACY_THREE_IDS.includes(example.id) ? "/" : "/three/";
    assert.equal(example.path, prefix + example.id);
  }
  const cases = [
    "wind-turbine", "warehouse-agv", "building-floors", "solar-patrol", "subterra", "flux-core", "assembly-hall", "turbofan",
    "hydro-works", "tideport", "strata", "factory", "heliostat", "skyport", "span", "refinery", "tomogram", "drone-ballet",
    "waste-to-energy",
  ];
  assert.deepEqual(THREE_EXAMPLES.slice(0, cases.length).map((example) => example.id), cases);
  assert.deepEqual(THREE_EXAMPLES.filter((example) => example.category === "实战场景").map((example) => example.id), cases);
});

test("Cesium 数据、分析和海上风场示例均保留独立入口", (): void => {
  assert.equal(DATA_EXAMPLE_IDS.length, 12);
  assert.equal(ANALYSIS_EXAMPLE_IDS.length, 12);
  const assigned = [...DATA_EXAMPLE_IDS, ...ANALYSIS_EXAMPLE_IDS];
  assert.equal(new Set(assigned).size, 24);
  assert.ok(!assigned.includes("offshore-wind"));
  const added = CESIUM_EXAMPLES.filter((example) => !LEGACY_CESIUM_IDS.includes(example.id));
  assert.deepEqual(sorted([...assigned, "offshore-wind", "wind-field", "rail-progress"]), sorted(added.map((example) => example.id)));
  for (const id of assigned) assert.ok(!LEGACY_CESIUM_IDS.includes(id));
});

test("海上风场位于 Cesium 实战场景首位", (): void => {
  const example = CESIUM_EXAMPLES.find((item) => item.id === "offshore-wind");
  assert.equal(example?.name, "海上风场");
  assert.equal(example?.category, "实战场景");
  assert.equal(CESIUM_EXAMPLES[0].id, "offshore-wind");
});

test("导航只汇总各页面的元数据，导入目录不会加载场景", async (): Promise<void> => {
  for (const [engine, catalog] of [["threejs", THREE_EXAMPLES], ["cesium", CESIUM_EXAMPLES]] as const) {
    const entry = `router/${engine}Catalog.ts`;
    const source = readFileSync(new URL("../src/" + entry, import.meta.url), "utf8");
    const paths = dependencies(entry, source);
    assert.deepEqual(sorted(paths), sorted(catalog.map(({ id }) => `pages/${engine}/${id}/meta.ts`)));
    for (const item of catalog) {
      const path = `pages/${engine}/${item.id}/meta.ts`;
      const metadata = readFileSync(new URL("../src/" + path, import.meta.url), "utf8");
      assert.equal(ts.preProcessFile(metadata, true, true).importedFiles.length, 0, path);
      const local: { example: unknown } = await import(new URL("../src/" + path, import.meta.url).href);
      assert.equal(item, local.example, path);
    }
  }
});
