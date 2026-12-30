import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getExampleEngine, type ExampleEngine } from "./navigation";
import { Icon, type IconProps } from "../../Icon";
import { FullscreenButton } from "../FullscreenButton";
import styles from "./index.module.scss";

interface NavigationExample {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  path: string;
}

export type ExampleCatalog = Record<ExampleEngine, NavigationExample[]>;

const categoryIcons: Record<string, IconProps["name"]> = {
  实战场景: "expand", 基础场景: "shell", 材质与光照: "sun", 模型与动画: "orbit",
  交互与编辑: "pointer", 特效与渲染: "flow", 性能与物理: "gauge", 地图与空间: "globe",
  图层: "expand", 单体对象: "shell", 场景: "globe", 可视化: "chart", 量测: "isolate",
  分析: "adjust", 编辑: "pointer", 数据加载: "parts", 性能: "gauge", 地形与量测: "terrain",
  场景特效: "flow", 动态场景: "orbit", 行业场景: "wire",
};

const tagIcons: Record<string, IconProps["name"]> = {
  OrbitControls: "orbit", PerspectiveCamera: "camera", "Camera.flyTo": "camera", Viewport: "camera",
  Lights: "sun", ShadowMap: "sun", AnimationMixer: "play", Raycaster: "pointer", "Scene.pick": "pointer",
  TransformControls: "move", 拖拽: "move", Bloom: "flow", ShaderMaterial: "flow", LOD: "gauge",
  Globe: "globe", GeoJSON: "globe", Panorama: "orbit", glTF: "shell", GLTFLoader: "shell",
  GeoJsonDataSource: "globe", ImageryLayer: "image", 本地影像: "image", 瓦片坐标: "grid",
  WMS: "expand", WMTS: "grid", CanvasTexture: "image", 空间标注: "labels",
  合成地形: "terrain", 地形采样: "terrain", 高程曲线: "chart", 交互量测: "isolate", 图层对比: "panelClose",
  聚焦: "zoom", 楼层拆分: "expand", 跟拍: "camera", 太阳能: "sun", 能源回收: "flow",
  地质分层: "terrain", 飞行轨迹: "orbit", 应力云图: "chart", 动态切片: "expand", 无人机编队: "grid",
};

function exampleIcon(tags: string[]): IconProps["name"] {
  for (const tag of tags) {
    if (Object.hasOwn(tagIcons, tag)) return tagIcons[tag];
  }
  return "wire";
}

/** 目录保持纯元数据，搜索和引擎切换不会提前下载对应的 3D 引擎。 */
export interface NavigationBarProps {
  catalog: ExampleCatalog;
  collapsed: boolean;
  onToggle: () => void;
  dark: boolean;
  onToggleTheme: () => void;
}

function NavigationBar({ catalog, collapsed, onToggle, dark, onToggleTheme }: NavigationBarProps): React.JSX.Element {
  const location = useLocation();
  const engine = getExampleEngine(location.pathname);
  // 两个引擎分别保存查询，切换后可继续先前的检索，不把 Three.js 的关键词带入 Cesium。
  const [queries, setQueries] = useState<Record<ExampleEngine, string>>({ three: "", cesium: "" });
  const examples = catalog[engine];
  const query = queries[engine];
  const search = query.trim().toLocaleLowerCase();
  const menus = useRef<HTMLDivElement>(null);
  const filtered = useMemo((): NavigationExample[] => {
    if (!search) return examples;
    return examples.filter((example): boolean => (
      [example.name, example.category, example.description, ...example.tags]
        .join(" ").toLocaleLowerCase().includes(search)
    ));
  }, [examples, search]);
  const groups = useMemo((): Map<string, NavigationExample[]> => {
    const result = new Map<string, NavigationExample[]>();
    filtered.forEach((example): void => {
      const group = result.get(example.category) ?? [];
      group.push(example);
      result.set(example.category, group);
    });
    return result;
  }, [filtered]);

  // 搜索词变化时展开所有结果，点选结果不打断目录的滚动位置。
  useLayoutEffect((): void => {
    const list = menus.current;
    if (!list || !search) return;
    list.querySelectorAll("details").forEach((group): void => { group.open = true; });
    list.scrollTop = 0;
  }, [engine, search]);

  // 直达链接、返回和横竖屏切换时让当前项留在可见范围，不抢走输入焦点。
  useLayoutEffect((): (() => void) | undefined => {
    const list = menus.current;
    if (!list || collapsed || search) return;
    const current = list.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    if (!current) return;
    const group = current.closest("details");
    if (group) group.open = true;
    const observer = new ResizeObserver((): void => current.scrollIntoView({ block: "nearest" }));
    // 折叠分组也会改变列表自身高度。只在导航区域改变尺寸时重新定位，避免打断浏览。
    observer.observe(list.closest("nav") ?? list);
    return (): void => observer.disconnect();
  }, [collapsed, location.pathname, search]);

  const toggleLabel = collapsed ? "展开目录" : "收起目录";
  const themeLabel = dark ? "切换到亮色模式" : "切换到暗色模式";
  return (
    <div className={styles.container} data-collapsed={collapsed}>
      <div className={styles.heading}>
        <Link className={styles.brand} to="/" aria-label="WebGL 场景与特效库首页">
          <img className={styles.brandIcon} src={import.meta.env.BASE_URL + "webgl.svg"} width="40" height="40" alt="" />
          <strong>WebGL</strong>
        </Link>
        <div className={styles.tools} role="group" aria-label="视图控制">
          <button type="button" title={themeLabel} aria-label={themeLabel} onClick={onToggleTheme}>
            <Icon name={dark ? "sun" : "moon"} />
          </button>
          <FullscreenButton />
          <button type="button" title={toggleLabel} aria-label={toggleLabel} aria-expanded={!collapsed}
            aria-controls="example-directory" onClick={onToggle}>
            <Icon name={collapsed ? "panelOpen" : "panelClose"} />
          </button>
        </div>
      </div>

      {/* 目录按键不触发场景快捷键，Esc 仍可退出全屏。 */}
      <div id="example-directory" className={styles.directory} hidden={collapsed}
        onKeyDown={(event): void => { if (event.key !== "Escape") event.stopPropagation(); }}>
        <div className={styles.engines} role="group" aria-label="切换示例引擎">
          <Link to="/orbit-controls" className={engine === "three" ? styles.engineActive : ""} aria-current={engine === "three" ? "true" : undefined}>
            <Icon name="wire" />Three.js <span>{catalog.three.length}</span>
          </Link>
          <Link to="/cesium/globe" className={engine === "cesium" ? styles.engineActive : ""} aria-current={engine === "cesium" ? "true" : undefined}>
            <Icon name="globe" />Cesium <span>{catalog.cesium.length}</span>
          </Link>
        </div>

        <label className={styles.search}>
          <Icon name="search" />
          <input type="search" name="example" autoComplete="off" spellCheck={false}
            aria-label={`搜索 ${engine === "cesium" ? "Cesium" : "Three.js"} 示例`} placeholder="搜索示例、分类…"
            value={query} onChange={(event): void => setQueries({ ...queries, [engine]: event.target.value })} />
        </label>

        <div className={styles.menuGlass}>
          <div className={styles.menus} ref={menus}>
            {Array.from(groups, ([category, items]): React.JSX.Element => (
              <details className={styles.group} key={`${engine}/${search ? "search" : "browse"}/${category}`}>
                <summary>
                  <Icon name={categoryIcons[category] ?? "parts"} />
                  {category}
                  <span>{items.length}</span>
                  <Icon name="chevron" />
                </summary>
                <ul>
                  {items.map((item): React.JSX.Element => (
                    <li key={item.id}>
                      <NavLink end to={item.path} title={item.description || item.name} className={styles.menu}>
                        {({ isActive }): React.JSX.Element => (
                          <>
                            <Icon name={exampleIcon(item.tags)} />
                            {item.name}
                            {isActive && <Icon name="check" />}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>

        <div className={styles.footer} role="status">
          <Icon name="parts" />{groups.size} 个分类<span>{filtered.length} 个示例</span>
        </div>
      </div>
    </div>
  );
}

export default NavigationBar;
