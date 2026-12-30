# WebGL 场景与特效库

**简体中文** | [English](README.en.md)

WebGL Scene Lab 收录 53 个 Three.js 示例和 53 个 CesiumJS 示例，用 React 和 TypeScript 编写。在左侧切换引擎，可以按分类浏览，也可以直接搜索示例名称。[在线演示](https://jasw555.github.io/webgl-scene-lab/)

## 本地运行

使用 Node.js 22.18 或更高版本、pnpm 11 和支持 WebGL2 的浏览器。

```sh
pnpm install
pnpm dev
```

默认开发地址为 `http://localhost:5176/`。每个示例都有独立的链接，复制浏览器地址即可分享当前页面。

## 示例入口

| 示例 | 可以试什么 |
| --- | --- |
| [风机拆解](https://jasw555.github.io/webgl-scene-lab/#/three/wind-turbine) | 拆开机舱，点击齿轮箱或发电机查看部件详情。 |
| [仓储小车](https://jasw555.github.io/webgl-scene-lab/#/three/warehouse-agv) | 跟拍小车从输送带接货、送往货架。关闭自动装卸后，在工位手动装货或卸货。 |
| [楼宇分层](https://jasw555.github.io/webgl-scene-lab/#/three/building-floors) | 选中楼栋展开各层，聚焦任一层，再点击房间开关灯带。 |
| [光伏巡检](https://jasw555.github.io/webgl-scene-lab/#/three/solar-patrol) | 跟拍无人机巡航，点击光伏板查看红外热像，回放热斑所在区域的扫描过程。 |
| [地下管网](https://jasw555.github.io/webgl-scene-lab/#/three/subterra) | 抬升街区，沿管线流向追踪支路，点选泵房或调蓄池查看详情。 |
| [机房到芯片](https://jasw555.github.io/webgl-scene-lab/#/three/flux-core) | 点选机柜，抽出服务器并揭开芯片液冷盖板，查看冷却液流向和热场分布。 |
| [机械臂工位](https://jasw555.github.io/webgl-scene-lab/#/three/assembly-hall) | 从七个机位观察抓取装门、焊装、喷涂、合装与质检，拖动节拍回看工位动作。 |
| [涡扇发动机](https://jasw555.github.io/webgl-scene-lab/#/three/turbofan) | 剖切机匣、拉开六段部件，改变油门观察双转子和气流，沿气路取样。 |
| [智能水利枢纽](https://jasw555.github.io/webgl-scene-lab/#/three/hydro-works) | 调节库区水位与各闸门开度，观察坝前水面和泄洪水流随工况变化。 |
| [无人码头](https://jasw555.github.io/webgl-scene-lab/#/three/tideport) | 跟随集装箱从船舱到堆场，回看岸桥、无人运输车与场桥的吊装交接。 |
| [智慧矿山](https://jasw555.github.io/webgl-scene-lab/#/three/strata) | 调整剖面位置和倾角查看地层，切换矿层跟随矿车穿过地下巷道。 |
| [智慧工厂](https://jasw555.github.io/webgl-scene-lab/#/three/factory) | 切换日景、夜景与白模，观察扫光掠过建筑立面，点选厂房和设备查看详情。 |
| [塔式光热与熔盐储能](https://jasw555.github.io/webgl-scene-lab/#/three/heliostat) | 改变时刻，查看定日镜如何追踪太阳并向塔顶聚光，沿输盐管道追踪热量传递。 |
| [国际机场](https://jasw555.github.io/webgl-scene-lab/#/three/skyport) | 从塔台跟踪客机起降，切换机位查看廊桥与地勤车辆作业。 |
| [跨海大桥](https://jasw555.github.io/webgl-scene-lab/#/three/span) | 调节风速与车流，对比桥面振型，沿主缆查看不同测点的受力变化。 |
| [原油分馏塔](https://jasw555.github.io/webgl-scene-lab/#/three/refinery) | 剖开塔身观察气泡和介质流向，切换原油种类与进料量查看各段分馏过程。 |
| [工业 CT](https://jasw555.github.io/webgl-scene-lab/#/three/tomogram) | 旋转剖切面、移动截面，查看工件内部结构并定位缺陷。 |
| [无人机光影秀](https://jasw555.github.io/webgl-scene-lab/#/three/drone-ballet) | 观察机群在不同编队间平滑变换，开启航迹并跟随单灯查看飞行路径。 |
| [垃圾焚烧发电工艺](https://jasw555.github.io/webgl-scene-lab/#/three/waste-to-energy) | 跟随抓斗投料，选中锅炉，分别追踪蒸汽发电与烟气净化路径。 |
| [交互风洞](https://jasw555.github.io/webgl-scene-lab/#/three/wind-tunnel) | 拖动圆柱、桥墩或椭圆截面，调节来流速度，切换流速、压力和涡量着色。 |
| [物理挂绳](https://jasw555.github.io/webgl-scene-lab/#/three/lanyard) | 拖动工牌再松手，观察绳节和卡片回摆，轻点卡面翻转。 |
| [玻璃环与弹性方阵](https://jasw555.github.io/webgl-scene-lab/#/three/glass-ring) | 划过玻璃环与方块，调整色散和拨动力度，拖动环绕展台。 |
| [海上风场](https://jasw555.github.io/webgl-scene-lab/#/cesium/offshore-wind) | 点选风机，查看连接升压站的海缆。进入机舱拆解部件后，可返回风场。 |
| [台风与分层风场](https://jasw555.github.io/webgl-scene-lab/#/cesium/wind-field) | 切换近地面、850 hPa、500 hPa 风场，回放一天的台风演变，在地图上点选采样。 |
| [轨交施工进度对比](https://jasw555.github.io/webgl-scene-lab/#/cesium/rail-progress) | 拖动施工日，查看立墩、架梁和铺轨过程，点选标段对比计划与实际进度。 |
| [三维地图](https://jasw555.github.io/webgl-scene-lab/#/map) | 点击省份让它升起，再点城市标记查看设备数量。 |
| [全局看房](https://jasw555.github.io/webgl-scene-lab/#/three/house-tour) | 在户型图上选一个房间，相机会绕开家具走过去。 |
| [迁徙飞线](https://jasw555.github.io/webgl-scene-lab/#/cesium/flylines) | 从武汉出发的五条航线共用一组速度和尾长控件。 |
| [地形剖面](https://jasw555.github.io/webgl-scene-lab/#/cesium/terrain-profile) | 沿山地剖线查看采样点，在图表上读出距离和高程。 |

## 源码目录

[路由入口](src/router/index.tsx) 组合 [Three.js 路由表](src/router/threejs.tsx) 和 [Cesium 路由表](src/router/cesium.tsx)。每个示例都有一条确定的路径，直接按需加载该目录的 `index.tsx`。每个示例的标题、说明和标签写在本地的 `meta.ts`。新增示例时在对应的引擎路由表登记入口，并把元数据加入 [Three.js 目录](src/router/threejsCatalog.ts) 或 [Cesium 目录](src/router/cesiumCatalog.ts)，运行 `pnpm test` 核对路径与页面。首页进入 `#/orbit-controls`，`#/cesium` 进入 `#/cesium/globe`。

- 页面放在 `src/pages/<引擎>/<示例 ID>/`。每个示例独立维护入口、场景、状态和专用样式。公共组件、样式规则和工具分别放在 `src/shared/components/`、`src/shared/styles/` 和 `src/shared/utils/`。共享代码不引用页面，示例之间通过路由联动。
- Three.js 示例在 `src/pages/threejs/`，画布事件与纹理工具在 `src/shared/threejs/`。
- [风机拆解](src/pages/threejs/wind-turbine/)和[仓储小车](src/pages/threejs/warehouse-agv/)共用拾取、高亮、相机聚焦和弹窗定位，参见[交互效果示例](src/shared/threejs/effects/README.md)。拆解进度取 0 到 1，镜头时长按秒传入。相机聚焦支持 `cancel()`，部件高亮和流光在卸载时调用 `dispose()`。
- [光伏巡检源码](src/pages/threejs/solar-patrol/) · [许可声明](public/licenses/solar-patrol.txt)
- [地下管网源码](src/pages/threejs/subterra/) · [许可声明](public/licenses/subterra.txt)
- [机房到芯片源码](src/pages/threejs/flux-core/) · [许可声明](public/licenses/flux-core.txt)
- [机械臂工位源码](src/pages/threejs/assembly-hall/)
- [涡扇发动机源码](src/pages/threejs/turbofan/) · [许可声明](public/licenses/turbofan.txt)
- [三维场景控件样式](src/shared/styles/_chrome.scss) 统一标题、对象选择、视角和播放控件。目录和场景面板共用亮暗两套玻璃样式。浅冰蓝底和深蓝文字标识主操作和当前机位，蓝色描边标识已开启的选项。参数较多的页面使用[可折叠面板](src/shared/components/ExampleOverlay.tsx)。例如[国际机场](src/pages/threejs/skyport/index.tsx)在页面内处理航班、机位和时间轴联动，通过 [useScene](src/shared/threejs/lab/useScene.ts) 管理渲染循环和资源释放，通过 [model.ts](src/pages/threejs/skyport/model.ts) 创建可选对象。[场景与素材许可](public/licenses/industrial-scenes.txt)
- Cesium 页面在 `src/pages/cesium/`。页面直接引入本例的 `setup.ts`，用 [useCesiumViewer](src/shared/cesium/useCesiumViewer.ts) 管理 Viewer 的初始化、重置和销毁。每个页面自行组合画布、按钮、滑块和专用弹窗。[Cesium 效果用法](src/shared/cesium/effects/README.md) · [海上风场入口](src/pages/cesium/offshore-wind/index.tsx)
- `public/` 保存地图、全景照片和建筑模型。重新生成示例 GLB 和 3D Tiles 入口可运行 `node scripts/generateCesiumAssets.mjs`。
- `tests/` 包含示例目录、几何计算、交互和资源释放的测试。

## 数据与量测

默认地球使用随 Cesium 分发的 Natural Earth II 底图，可免 Token 浏览。OpenStreetMap、NASA GIBS 影像和 GeoSolutions WFS 在点击对应的加载按钮后联网。示例中的山地、城区和设备指标由本地数据生成。

台风风场使用本地生成的时变矢量网格，轨交示例采用虚构线路和工期。交互风洞采用二维格子玻尔兹曼法，色标用于定性比较绕流。以上示例用于演示交互和渲染，不用于天气预报、施工验收或工程计算。

距离沿 WGS84 椭球计算。面积是局部切平面上的投影面积，适合顶点跨度在 100 km 以内、边线无交叉的多边形。地形通视沿视线离散采样，两次采样之间的窄障碍可能漏过。

Cesium 示例的分类参考了 KQ WebGL，星港夜景参考了《数字城市 2.0》。[KQ 示例目录](https://support.kqgeo.com:18700/#/webgl/examples) · [数字城市 2.0](https://support.kqgeo.com:18700/examples/webgl/9_0_1digitalCity2.html)

## 检查与构建

`pnpm lint` 检查代码，`pnpm type-check` 检查类型，`pnpm test` 运行测试。用 `pnpm build` 构建，再用 `pnpm preview` 预览。静态部署时复制完整的 `dist/`，其中 `cesium/` 包含地球底图和 Web Worker。
