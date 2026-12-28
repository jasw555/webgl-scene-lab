export interface ThreeExample {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  path: string;
}

/** 目录保持为纯数据，导航和搜索不会提前加载渲染引擎。 */
export const THREE_EXAMPLES = [
  { id: "wind-turbine", name: "风机拆解", category: "实战场景", description: "拆开风机机舱，点击部件查看传动结构和工作原理。", tags: ["风电", "风力发电机", "爆炸图", "部件点选", "聚焦", "跟随弹窗", "流光"], path: "/three/wind-turbine" },
  { id: "warehouse-agv", name: "仓储小车", category: "实战场景", description: "跟随仓储小车沿路线巡游，观察它在输送带旁停靠和装卸货物。", tags: ["AGV", "巡游", "装卸", "跟拍", "输送带", "跟随弹窗"], path: "/three/warehouse-agv" },
  { id: "building-floors", name: "楼宇分层", category: "实战场景", description: "园区内三栋楼分别有 20、14 和 8 层。选中楼栋展开楼层，进入单层后点选房间并开关灯带。", tags: ["智慧园区", "楼层拆分", "单层聚焦", "房间点选", "灯带开关"], path: "/three/building-floors" },
  { id: "solar-patrol", name: "光伏巡检", category: "实战场景", description: "跟拍巡航中的无人机，观察扫描范围。点击光伏板聚焦，切换红外热像并回放热斑。", tags: ["无人机巡航", "跟拍", "扫描范围", "点选聚焦", "红外热像", "热斑回放"], path: "/three/solar-patrol" },
  { id: "subterra", name: "地下管网", category: "实战场景", description: "抬升街区，沿生活给水、集中供热和雨水回用管线追踪支路。点击管段或设施，高亮并聚焦查看详情。", tags: ["地上地下", "街区抬升", "管线流向", "支路追踪", "点击高亮", "聚焦弹窗", "泵房", "调蓄池"], path: "/three/subterra" },
  { id: "flux-core", name: "机房到芯片", category: "实战场景", description: "在机房点选机柜，抽出服务器并揭开芯片液冷盖板，观察冷却液流向和热场分布。", tags: ["逐级下钻", "设备点选", "高亮", "聚焦弹窗", "液冷流光", "热场"], path: "/three/flux-core" },
  { id: "assembly-hall", name: "机械臂工位", category: "实战场景", description: "沿汽车总装线观察机械臂抓取、搬运与装门，点选工位聚焦，拖动节拍回看动作。", tags: ["智能制造", "汽车总装", "焊装", "喷涂", "车门装配", "机械臂", "工位联动", "质检", "抓取"], path: "/three/assembly-hall" },
  { id: "turbofan", name: "涡扇发动机", category: "实战场景", description: "剖切机匣，沿轴向拆解六段核心部件，调节油门观察双转子和内外涵气流。", tags: ["航空", "双转子", "剖切", "拆解", "叶片", "气流", "温度取样", "燃烧室", "聚焦"], path: "/three/turbofan" },
  { id: "hydro-works", name: "智能水利枢纽", category: "实战场景", description: "调节库区水位与各闸门开度，观察坝前水面和泄洪水流随工况变化。", tags: ["水坝", "动态水面", "水位", "闸门", "泄洪"], path: "/three/hydro-works" },
  { id: "tideport", name: "无人码头", category: "实战场景", description: "跟随集装箱从船舱到堆场，回看岸桥、无人运输车与场桥的吊装交接。", tags: ["港口", "集装箱", "吊装", "无人车", "岸桥", "场桥", "货物交接"], path: "/three/tideport" },
  { id: "strata", name: "智慧矿山", category: "实战场景", description: "调整剖面位置和倾角查看地层，切换矿层跟随矿车穿过地下巷道。", tags: ["地质分层", "地层剖切", "地下漫游", "通风", "矿车"], path: "/three/strata" },
  { id: "factory", name: "智慧工厂", category: "实战场景", description: "切换日景、夜景与白模，观察扫光掠过建筑立面，点选厂房和设备查看详情。", tags: ["工业园区", "建筑扫光", "白模", "昼夜切换", "冷却塔", "管廊"], path: "/three/factory" },
  { id: "heliostat", name: "塔式光热与熔盐储能", category: "实战场景", description: "改变时刻，查看定日镜如何追踪太阳并向塔顶聚光，沿输盐管道追踪热量传递。", tags: ["太阳能", "定日镜", "光束汇聚", "吸热塔", "熔盐储热", "能量传递"], path: "/three/heliostat" },
  { id: "skyport", name: "国际机场", category: "实战场景", description: "从塔台跟踪客机起降，切换机位查看廊桥与地勤车辆作业。", tags: ["航空", "飞行轨迹", "起降姿态", "航班调度", "机坪", "跑道灯光"], path: "/three/skyport" },
  { id: "span", name: "跨海大桥", category: "实战场景", description: "调节风速与车流，对比桥面振型，沿主缆查看不同测点的受力变化。", tags: ["悬索桥", "结构形变", "应力云图", "车流", "索力", "振型"], path: "/three/span" },
  { id: "refinery", name: "原油分馏塔", category: "实战场景", description: "剖开塔身观察气泡和介质流向，切换原油种类与进料量查看各段分馏过程。", tags: ["石油化工", "塔盘", "蒸馏", "介质流动", "设备联动"], path: "/three/refinery" },
  { id: "tomogram", name: "工业 CT", category: "实战场景", description: "旋转剖切面、移动截面，查看工件内部结构并定位缺陷。", tags: ["工业检测", "体积渲染", "动态切片", "内部缺陷", "无损检测"], path: "/three/tomogram" },
  { id: "drone-ballet", name: "无人机光影秀", category: "实战场景", description: "观察机群在不同编队间平滑变换，开启航迹并跟随单灯查看飞行路径。", tags: ["无人机编队", "实例化", "粒子", "形态过渡", "轨迹追踪"], path: "/three/drone-ballet" },
  { id: "orbit-controls", name: "轨道控制器", category: "基础场景", description: "相机环绕、缩放与平移。", tags: ["Camera", "OrbitControls"], path: "/orbit-controls" },
  { id: "geometries", name: "几何体与法线", category: "基础场景", description: "切换几何体和细分级数，用线框或法线颜色查看网格。", tags: ["BufferGeometry", "NormalMaterial"], path: "/three/geometries" },
  { id: "cameras", name: "透视与正交相机", category: "基础场景", description: "对比透视缩短与正交投影，调节视野并观察相同尺寸的物体。", tags: ["PerspectiveCamera", "OrthographicCamera"], path: "/three/cameras" },
  { id: "materials", name: "PBR 材质", category: "材质与光照", description: "调整金属度、粗糙度、清漆和透射，比较塑料、金属与玻璃。", tags: ["MeshPhysicalMaterial", "PBR"], path: "/three/materials" },
  { id: "lighting", name: "灯光与阴影", category: "材质与光照", description: "切换平行光、聚光灯和点光源，调节光照与实时阴影。", tags: ["Lights", "ShadowMap"], path: "/three/lighting" },
  { id: "model-loader", name: "glTF 模型加载", category: "模型与动画", description: "加载建筑模型，调整大小和朝向，或切换为线框。", tags: ["GLTFLoader", "本地模型"], path: "/three/model-loader" },
  { id: "animation", name: "关键帧动画", category: "模型与动画", description: "用 AnimationMixer 播放巡航、挥手和弹跳关键帧，调节速度、暂停或从头播放。", tags: ["AnimationMixer", "KeyframeTrack"], path: "/three/animation" },
  { id: "curves", name: "曲线路径运动", category: "模型与动画", description: "切换起伏环线与空间 8 字路径，按弧长控制速度、沿切线调整朝向，并可暂停或隐藏路线。", tags: ["CatmullRomCurve3", "路径动画"], path: "/three/curves" },
  { id: "picking", name: "射线拾取", category: "交互与编辑", description: "点击或悬停物体，读取业务属性并切换高亮。", tags: ["Raycaster", "交互事件"], path: "/three/picking" },
  { id: "transform", name: "变换控制器", category: "交互与编辑", description: "通过轴向手柄平移、旋转和缩放模型，切换局部坐标与吸附。", tags: ["TransformControls", "编辑"], path: "/three/transform" },
  { id: "particles", name: "粒子星系", category: "特效与渲染", description: "用 2,000 到 30,000 颗粒子绘制四条旋臂，可调整粒子大小和星系转速。", tags: ["Points", "BufferGeometry"], path: "/three/particles" },
  { id: "clipping", name: "局部剖切", category: "特效与渲染", description: "沿 X、Y、Z 轴调整局部裁剪平面，开关辅助线与双面材质；切口为开放截面。", tags: ["ClippingPlanes", "剖切"], path: "/three/clipping" },
  { id: "render-target", name: "离屏渲染", category: "特效与渲染", description: "将独立场景实时映射到屏幕，切换离屏分辨率、物体、旋转速度与暂停状态。", tags: ["WebGLRenderTarget", "useFBO"], path: "/three/render-target" },
  { id: "postprocessing", name: "后处理", category: "特效与渲染", description: "组合辉光、景深和色调效果。", tags: ["Bloom", "EffectComposer"], path: "/postprocessing" },
  { id: "shader", name: "着色器", category: "特效与渲染", description: "探索程序材质与 GPU 动画。", tags: ["ShaderMaterial", "GLSL"], path: "/shader" },
  { id: "instancing", name: "实例化", category: "性能与物理", description: "批量绘制大量重复物体，减少绘制调用。", tags: ["InstancedMesh", "性能"], path: "/instancing" },
  { id: "physics", name: "物理世界", category: "性能与物理", description: "刚体碰撞与物理模拟。", tags: ["Rapier", "RigidBody"], path: "/physics" },
  { id: "map", name: "三维地图", category: "地图与空间", description: "挤出中国地图、省份升降和城市撒点。", tags: ["GeoJSON", "点击信息"], path: "/map" },
  { id: "panorama", name: "全景图", category: "地图与空间", description: "全景贴图和空间漫游。", tags: ["Panorama", "Texture"], path: "/panorama" },
  { id: "vr-house", name: "VR看房", category: "地图与空间", description: "室内空间和看房交互。", tags: ["VR", "空间导航"], path: "/vr-house" },
  { id: "house-tour", name: "全局看房", category: "地图与空间", description: "在约 80 平方米的两居室内漫游，点击房间或地面即可步行前往。", tags: ["完整三维户型", "点击漫游", "A* 寻路"], path: "/three/house-tour" },
  { id: "textures", name: "纹理与 UV", category: "材质与光照", description: "调整本地棋盘的 UV 重复与旋转，对比最近邻、线性加 Mipmap 采样，并切换平面与立方体。", tags: ["CanvasTexture","UV"], path: "/three/textures" },
  { id: "sprites", name: "精灵与标注", category: "交互与编辑", description: "用本地纹理生成始终朝向相机的 Sprite 标注，调节尺寸、距离衰减与场景遮挡。", tags: ["Sprite","空间标注"], path: "/three/sprites" },
  { id: "lod", name: "多级细节 LOD", category: "性能与物理", description: "根据相机距离自动切换三级球体网格，显示当前等级并用线框比较复杂度。", tags: ["LOD","距离分级"], path: "/three/lod" },
  { id: "morph", name: "形态变形", category: "模型与动画", description: "通过位置和法线 Morph Target 在球体、立方体和波纹形态间混合，支持权重调节与自动播放。", tags: ["MorphTargets","顶点插值"], path: "/three/morph" },
  { id: "skinning", name: "骨骼蒙皮", category: "模型与动画", description: "将顶点按权重绑定到骨骼，控制骨骼弯曲并观察连续的网格变形。", tags: ["SkinnedMesh","Skeleton"], path: "/three/skinning" },
  { id: "drag-controls", name: "拖拽摆放", category: "交互与编辑", description: "将物体拖动到地面上的指定位置，切换网格吸附并读取坐标。", tags: ["射线与平面","拖拽"], path: "/three/drag-controls" },
  { id: "decals", name: "贴花投射", category: "材质与光照", description: "点击球面贴上图案，可调整下一张贴花的大小和方向。", tags: ["DecalGeometry","表面交互"], path: "/three/decals" },
  { id: "reflector", name: "平面反射", category: "特效与渲染", description: "使用反射相机与离屏纹理绘制动态镜面，比较反射精度和普通平面。", tags: ["Reflector","镜面"], path: "/three/reflector" },
  { id: "multi-view", name: "多视口渲染", category: "特效与渲染", description: "从透视、俯视和侧视三个角度同时观察模型。", tags: ["Viewport","Scissor","多相机"], path: "/three/multi-view" },
  { id: "instanced-picking", name: "实例拾取", category: "性能与物理", description: "点击柱体查看实例编号，也可以按编号选中并高亮。", tags: ["InstancedMesh","instanceId"], path: "/three/instanced-picking" },
] as const satisfies readonly ThreeExample[];

// 历史示例保留根路径，只有 /three/:exampleId 的目录项交给通用入口。
export type ThreePageId = Extract<(typeof THREE_EXAMPLES)[number], { path: `/three/${string}` }>["id"];

export function getThreeExample(id: string | undefined): ThreeExample | undefined {
  return THREE_EXAMPLES.find((example: ThreeExample): boolean => example.id === id);
}
