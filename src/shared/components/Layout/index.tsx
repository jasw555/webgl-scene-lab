import { Outlet } from "react-router-dom";
import { Suspense, useRef } from "react";
import styles from "./index.module.scss";
import NavigationBar, { type ExampleCatalog } from "./NavigationBar";
import { FullscreenContext, useDisplay } from "./useDisplay";

export interface LayoutProps { catalog: ExampleCatalog }

function Layout({ catalog }: LayoutProps): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null);
  const display = useDisplay(root);
  return (
    <FullscreenContext.Provider value={display}>
      <div ref={root} className={styles.container} id="global-layout-container" data-transparent-interactive="true">
        <nav aria-label="WebGL 场景与特效库导航" data-collapsed={display.collapsed}>
          <NavigationBar catalog={catalog} collapsed={display.collapsed} onToggle={display.toggleDirectory} />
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
