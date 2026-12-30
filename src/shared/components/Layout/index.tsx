import { Outlet } from "react-router-dom";
import { Suspense, useRef, useState } from "react";
import styles from "./index.module.scss";
import NavigationBar, { type ExampleCatalog } from "./NavigationBar";
import { FullscreenContext, useDisplay } from "./useDisplay";

export interface LayoutProps { catalog: ExampleCatalog }

const themeKey = "webgl-scene-lab.theme";
type Theme = "light" | "dark";

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeKey) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function Layout({ catalog }: LayoutProps): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null);
  const display = useDisplay(root);
  const [theme, setTheme] = useState<Theme>(readTheme);
  function toggleTheme(): void {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // 禁用本地存储时，仍可在当前页面切换主题。
    }
  }

  return (
    <FullscreenContext.Provider value={display}>
      <div ref={root} className={styles.container} id="global-layout-container" data-transparent-interactive="true" data-theme={theme}>
        <nav aria-label="WebGL 场景与特效库导航" data-collapsed={display.collapsed}>
          <NavigationBar catalog={catalog} collapsed={display.collapsed} onToggle={display.toggleDirectory}
            dark={theme === "dark"} onToggleTheme={toggleTheme} />
        </nav>

        <main>
          <Suspense fallback={<div className={styles.loading} role="status">正在加载示例…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </FullscreenContext.Provider>
  );
}

export default Layout;
