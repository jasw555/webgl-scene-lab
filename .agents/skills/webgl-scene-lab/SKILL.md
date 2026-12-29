---
name: webgl-scene-lab
description: 在 webgl-scene-lab 项目中新增、改造或验收 Three.js 与 CesiumJS 三维案例，处理目录接入、场景拾取、空间弹窗、镜头、动效复用和浏览器回归。用于独立场景或其交互效果，纯文档和常规站点样式调整无需启用。
---

# 三维场景开发与验收

下列路径均相对项目根目录。根据用户当次请求选择实现或仅审查。开始时检查工作区和最近的项目规则，保留尚未提交的改动。

## 明确场景边界

- 对照用户指定素材、已采用的本地方案和实际源码。分别确认主体、视角、光照、运动顺序、可点击对象及退出操作。把关键动作写成可观察的验收条件。
- 独立场景优先让模型占据主体。移除无关看板后按剩余画幅构图，保留必要控件和与对象关联的说明。对照原例区分可复用代码、外部模型、图片和字体，逐项核实许可并随分发保留所需声明。
- 私人调研、候选清单和方案留在本地，检查 Git 忽略与构建输出。资源使用项目相对路径，兼容 GitHub Pages 子目录。

## 接入与复用

- 按引擎和示例 ID 建目录。Three.js 使用 src/pages/threejs/<id>/index.tsx，Cesium 使用 src/pages/cesium/<id>/index.tsx。入口、设备逻辑、专用样式与资源放在示例内，保留既有地址，避免示例互相导入。
- 页面内容放在 src/pages/。公共组件、样式规则和工具集中在同级 src/shared/ 下的 components、styles、utils。单引擎复用能力按 threejs、cesium 分组。共享代码不导入页面，专用实现留在示例中。
- 同类标题、对象选择、机位与播放控件沿用 src/shared/styles/_chrome.scss。主操作与当前机位用冰蓝实色，选中的开关按钮用冰蓝描边，普通参数面板沿用 src/shared/components/ExampleOverlay.tsx。能使用现成效果就直接使用，操作流程由各示例管理，不强制套用通用播放器。

- 每个示例默认导出独立页面组件。在 `src/router/threejs.tsx` 或 `src/router/cesium.tsx` 写明具体路径，用 React.lazy 直接导入对应页面。由 `src/router/index.tsx` 统一组合路由并处理默认跳转和错误地址。保留历史根路径与联动参数。
- 标题、分类、说明和标签就近维护在各示例的 `meta.ts`，只导出纯数据。在 `src/router/threejsCatalog.ts` 或 `src/router/cesiumCatalog.ts` 调整导航顺序。页面和共享代码均不读取导航目录。同步核对 `tests/example-catalog.test.ts` 和 README。
- 页面自主组合画布、弹窗、对象列表、机位和播放控件。参数默认值和联动、时序、选中状态与专用样式留在本例。不要向公共组件传入整页配置，不在共享样式和通用工具中为单个示例设置分支。仅按稳定职责复用工具和组件。
- Three.js 需要彻底重建场景时使用 ResettableScene。程序化场景可参考 `src/pages/threejs/skyport/`，用 useScene 驱动本例模型，连续状态保留在帧循环中。Cesium 页面使用同目录 setup.ts 配合 useCesiumViewer，按需组合 CesiumCanvas 和面板，重置时一并还原本页状态。
- 优先查看 `src/shared/threejs/effects/` 与使用处。用 `createPartHighlight` 管理共享材质，`createCameraFocus` 插值位置和注视点，`createAnchorProjector` 将对象映射到画布 CSS 像素。需要时再用 `createExplodedView` 或 `createFlowPath`。设备拆解参考 `src/pages/threejs/wind-turbine/`，路径行驶和镜头接管参考 `src/pages/threejs/warehouse-agv/`。稳定效果独立导出，业务指令留在场景。
- 将连续运动放进引擎帧循环，React 只同步离散状态。按秒推进，页面恢复时限制异常时间步长。运动、镜头、选择分别管理，手动操作能打断镜头。透明装饰与已隐藏对象不拦截拾取，区分点击、拖动和多指操作。
- 镜头更新后再投影。弹窗按画布实际边界避让，检查背面、离屏和回到视野。为点选提供键盘入口，支持关闭、复位、窄屏和减少动态效果。按需渲染时记得让异步变化、控件和过渡触发下一帧。
- 在卸载时解绑事件、停止帧任务，释放自己创建的实例缓冲、材质、几何和纹理，避免误释放共用缓存。检查 StrictMode 重挂载和资源加载中离开页面。

## 验收并记录

1. 对纯逻辑和真实场景对象做断言。按需覆盖反复拆合、路径接缝、货物交接、聚焦取消、共享材质还原和资源销毁。用 `pnpm type-check`、`pnpm lint`、`pnpm test` 检查。
2. 按任务权限构建。保留现有产物时用 `pnpm exec vite build --outDir <新建的独立输出路径>`。只提供构建目录做静态预览，验证子路径直达、刷新、资源状态及懒加载分包大小。
3. 浏览器检查桌面与窄屏截图。用真实指针点模型，再切换目标、拖动、缩放、点击空白、按 Esc、暂停和复位。检查弹窗跟随、离屏、操作区遮挡、减少动态效果和跨页返回。运动案例至少走完一个闭环，比较关键帧位置和姿态。暂停后核对无多余绘制。
4. 区分已验证结果、未覆盖设备与已有警告。交付本地入口、复用文件、测试结果和实际发布状态。执行提交、推送或部署前核对用户授权。
