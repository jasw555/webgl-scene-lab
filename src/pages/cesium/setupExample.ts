import type { Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";

type Setup = (viewer: Viewer, report: Reporter, search: string) => ExampleSession | Promise<ExampleSession>;

// 目录名与 URL 中的示例 ID 一致，每个入口按需加载，避免访问地球时加载全部业务模块。
const scenes = import.meta.glob<Setup>("./*/index.ts", { import: "setup" });

export async function setupExample(id: string, viewer: Viewer, report: Reporter, search: string = ""): Promise<ExampleSession> {
  if (viewer.isDestroyed()) return {};
  const load = scenes[`./${id}/index.ts`];
  if (!load) throw new Error(`未实现的示例：${id}`);
  const setup = await load();
  // 路由切换时 Viewer 可能先于模块加载完成而销毁。场景内的异步操作仍需各自检查并清理。
  return viewer.isDestroyed() ? {} : setup(viewer, report, search);
}
