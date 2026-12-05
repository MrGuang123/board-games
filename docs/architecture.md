# 五子棋 — 技术方案

## 1. 目标与边界

网页端 3D 五子棋。画面用 React Three Fiber，客户端状态用 zustand。第一版包含本地双人对战与人机对战，AI 在浏览器的 Web Worker 中本地计算，无账号、无服务端。阶段 11 增加学棋：文字说明、分课练习和内置棋谱，会话与对局状态分开。

不做：联网对战、账号、禁手、服务端或 WASM 的 AI 引擎。

## 2. 技术栈

版本以 `package.json` 为准。

| 包 / 工具 | 版本 | 用途 |
|---|---|---|
| vite | ^8.3.0 | 开发与构建 |
| typescript | ~6.0.2 | 类型 |
| react / react-dom | ^19.2.8 | 界面 |
| zustand | ^5.0.15 | 客户端状态 |
| react-router-dom | ^7.18.4 | 页面路由 |
| tailwindcss / @tailwindcss/vite | ^4.3.3 | 样式 |
| three | ^0.186.1 | 3D 渲染 |
| @react-three/fiber | ^9.8.1 | 在 React 中使用 three |
| @react-three/drei | ^10.7.9 | 常用 3D 辅助（OrbitControls、Environment、Lightformer、ContactShadows、useCursor） |
| oxlint | ^1.81.0 | 代码检查 |
| vitest | ^5.0.3 | 规则、AI 引擎、store 与工具函数的单元测试 |
| Web Worker | 浏览器内置 | AI 后台计算；Vite 原生支持 `new Worker(new URL(...), { type: 'module' })`，不需要新依赖 |

脚本：`npm run dev` / `build` / `lint` / `test` / `preview`；9.7 新增 `npm run ai:bench`（难度梯度自对弈）。

不引入动画库和后期处理库：动画用 `useFrame` 加自写缓动函数实现，发光用自发光材质实现。AI 引擎自行实现，不引入第三方五子棋库。确需引入时，先在 `docs/requirements.md` 的变更记录中说明。

## 3. 目录结构

现有目录职责不变。下面是当前结构，标注"阶段 9"的为人机对战计划新增：

```text
src/
├── main.tsx
├── index.css                 Tailwind 入口与 @theme 色板、字体
├── routers/index.tsx         路由表：/ 棋种首页、/gomoku、/play、/learn、/checkers、/xiangqi
├── pages/
│   ├── Home/index.tsx        首页：演示棋局、开始 / 继续对局；阶段 11 增加学棋入口
│   ├── Play/index.tsx        对局页：BoardSurface + MatchLayout + 各调度组件
│   ├── Learn/index.tsx       阶段 11：学棋首页
│   ├── LearnGuide/index.tsx  阶段 11：文字说明
│   ├── LearnLesson/index.tsx 阶段 11：一课
│   └── LearnRecord/index.tsx 阶段 11：一谱
├── content/
│   ├── board.ts              棋盘尺寸、星位、3D 尺寸与颜色常量
│   ├── animation.ts          动画时长常量（含减少动效版本）、清盘节奏
│   ├── demo.ts               首页演示棋局
│   ├── ai.ts                 阶段 9：最短思考时间、超时时长等节奏常量
│   └── learn/                阶段 11：说明文字、8 课、8 谱（静态数据）
├── game/                     纯函数规则层，不依赖 React / three / zustand
│   ├── types.ts              含阶段 9 的 GameMode、AiLevel、MatchConfig
│   ├── board.ts              createInitialState、isInside、toIndex、getCell
│   ├── rules.ts              placeStone、findWinLines、undoMove；阶段 9 增加 undoRound
│   ├── notation.ts           formatPoint、parsePoint
│   ├── match.ts              阶段 9：aiPlayer、isAiTurn 等对局配置辅助
│   └── *.test.ts
├── ai/                       阶段 9：AI 引擎，纯函数，可在 Worker 与 Vitest 中运行
│   ├── types.ts              引擎输入输出
│   ├── levels.ts             三档难度参数
│   ├── random.ts             可设种子的伪随机
│   ├── patterns.ts           棋型识别与分值
│   ├── evaluate.ts           候选点、单点评分、威胁分类
│   ├── search.ts             α-β 搜索、迭代加深、置换表
│   ├── vcf.ts                连续冲四算杀
│   ├── index.ts              入口 chooseMove
│   ├── worker.ts             Worker 入口
│   └── *.test.ts             含难度梯度自对弈（ai:bench）
├── learn/                    阶段 11：场面推进，纯函数，只调用 src/game
│   ├── types.ts              课、谱、步骤
│   ├── session.ts            判断可下、走错次数、前进、白棋应手
│   ├── progress.ts           本地进度的解析与保存
│   └── *.test.ts             LT1–LT9
├── stores/
│   ├── app.ts                项目名
│   ├── game.ts               对局状态（唯一事实来源）
│   ├── session.ts            跨 store 的操作编排：悔棋、重开、清盘；阶段 9 增加开新对局
│   ├── settings.ts           用户偏好（持久化）
│   ├── ui.ts                 界面临时状态
│   └── learn.ts              阶段 11：学棋会话与完成进度，不写入对局 store
├── components/               一个组件一个目录，由 index.ts 统一导出
│   ├── GameCanvas/           Canvas、灯光、环境、桌面
│   ├── CameraRig/            相机、轨道控制、镜头补间
│   ├── Board/                盘体与盘面贴图
│   ├── Stone/  Stones/       单颗棋子 / 全部棋子与退场副本
│   ├── BoardInput/           交互平面、吸附、点击与触屏确认
│   ├── HoverStone/  LastMoveMarker/  Ripple/  WinEffect/
│   ├── MatchLayout/  MatchSetup/  MatchSettlement/  matchText.ts
│   ├── Dialogs/              按 activeDialog 渲染弹窗
│   ├── ResultDialog/  ConfirmDialog/  SettingsPanel/  RulesDialog/
│   ├── NewGameDialog/        阶段 9：新对局面板
│   ├── AudioDirector/        监听状态变化播放音效，不渲染
│   ├── MotionSync/           把减少动效设置同步到 <html data-motion>，不渲染
│   ├── AiDirector/           阶段 9：人机回合调度，不渲染
│   ├── WebGLFallback/        WebGL 2 不可用提示
│   ├── LearnBoardInput/      阶段 11：学棋点击层，不调用 useGame.place
│   ├── HintMarker/           阶段 11：第二次走错时标出可下的点
│   └── Button/  IconButton/  Panel/  Modal/  Icon/
└── utils/                    由 index.ts 统一导出
    ├── coords.ts             棋盘坐标与世界坐标互转
    ├── camera.ts             相机位置与默认距离
    ├── easing.ts             缓动函数
    ├── format.ts             时长格式化、类名拼接
    ├── motion.ts             合并系统与用户的减少动效设置
    ├── raycast.ts            装饰物体不参与射线检测
    ├── sound.ts              Web Audio 音效合成
    ├── webgl.ts              WebGL 2 检测
    └── aiClient.ts           阶段 9：Worker 管理、请求编号、取消、超时与兜底
```

## 4. 坐标系

- 棋盘坐标 `Point = { x, y }`：`x` 为列 0–14（A–O，从左到右），`y` 为行 0–14（1–15，从玩家一侧到远端）
- 世界坐标：Y 轴向上，盘面顶面为 `y = 0`，盘面中心在原点；默认相机位于 +Z 一侧，所以第 1 行最靠近玩家

```text
worldX = (x − 7) × CELL_SIZE
worldZ = (7 − y) × CELL_SIZE
棋子中心高度 = STONE_HEIGHT / 2
```

反向换算：`x = round(worldX / CELL_SIZE + 7)`，`y = round(7 − worldZ / CELL_SIZE)`，结果不在 0–14 内视为棋盘外。

## 5. 数据模型

```ts
export type Player = 'black' | 'white'
export type Cell = Player | null
export type Point = { x: number; y: number }
export type Move = { point: Point; player: Player }
export type WinLine = Point[]
export type GameStatus = 'playing' | 'won' | 'draw'

export type GameState = {
  board: Cell[]
  moves: Move[]
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  winLines: WinLine[]
}

export type PlaceResult =
  | { ok: true; state: GameState }
  | { ok: false; reason: 'out_of_bounds' | 'occupied' | 'game_over' }

// 阶段 9
export type GameMode = 'pvp' | 'ai'
export type AiLevel = 'easy' | 'medium' | 'hard'
export type MatchConfig =
  | { mode: 'pvp' }
  | { mode: 'ai'; level: AiLevel; human: Player }
```

- `board` 长度 225，索引为 `y × 15 + x`，用于 O(1) 查询
- `moves` 是完整落子记录，用于悔棋、最后一手、手数、对局手数列表（M7）和刷新恢复。教学棋谱不写在这里
- `WinLine` 按方向从一端到另一端排序，长度 ≥ 5
- 所有规则函数返回新对象，不修改入参
- `MatchConfig` 不进入 `GameState`：规则层与模式无关，人机悔棋的 `undoRound(state, human)` 只需要知道玩家颜色
- 新对局面板的执子"随机"（P2）在开局时解析为具体颜色，`human` 只存 `black` 或 `white`

## 6. 状态管理

| store | 文件 | 内容 | 持久化 |
|---|---|---|---|
| `useGame` | `game.ts` | `GameState`、`startedAt`、`endedAt`、`restartCount`；阶段 9 增加 `config`、`version`；动作 `place`、`undo`、`restart`，阶段 9 增加 `start(config)` | 否（P2 的 M10 持久化 `moves` 与 `config`） |
| `useSettings` | `settings.ts` | 音效、坐标、触屏确认、减少动效、手数；阶段 9 增加 `lastMatchConfig` | `localStorage` |
| `useUi` | `ui.ts` | `hoverPoint`、`pendingPoint`、`cameraMode`、`activeDialog`、`isClearing`、`rejected`、`statusFlashAt` 与胜利演出状态；阶段 9 的 `DialogId` 增加 `newGame` | 否 |
| `useApp` | `app.ts` | 项目名 | 否 |
| `useLearn` | `learn.ts` | 阶段 11：当前课或谱的会话、完成的课和谱 | `localStorage` 键 `five-in-a-row:learn`，只存完成 id |

约定：

- `useGame` 是对局的唯一事实来源，动作内部只调用 `src/game` 的纯函数
- 涉及多个 store 的操作（悔棋、重开、清盘、开新对局）放在 `session.ts`，组件只调用这里的函数
- 组件用选择器只订阅需要的字段；`useFrame` 中通过 `getState()` 读取，避免每帧触发重渲染
- 组件内部状态只存放纯表现数据（如退场中的棋子），不存放对局数据
- 阶段 9：
  - `version` 在每次落子、悔棋、重开、开局时加 1，用来判断 AI 结果是否过期
  - `undo` 在人机模式下调用 `undoRound(state, config.human)`，双人模式仍调用 `undoMove`
  - "是否 AI 回合"由 `isAiTurn(state, config)` 派生，不另存状态；玩家卡思考动画、状态文字、输入锁定都读这一个函数
  - `lastMatchConfig` 只记住面板上的选择，与当前对局的 `config` 分开；`sanitizeSettings` 对非法值回退到默认配置

```mermaid
flowchart LR
  Pointer["指针事件"] --> BoardInput
  BoardInput -->|落子| Game["useGame"]
  BoardInput -->|悬停 / 待确认 / 被拒| Ui["useUi"]
  Game -->|调用| Rules["src/game 纯函数"]
  Session["session.ts"] -->|悔棋 / 重开 / 开新对局| Game
  Session --> Ui
  Game --> Stones
  Game --> MatchLayout
  Game --> WinEffect
  Game -->|轮到 AI| AiDirector
  AiDirector -->|请求 / 取消| Client["aiClient"]
  Client <-->|消息| Worker["AI Worker（src/ai）"]
  AiDirector -->|校验后落子| Game
  Ui --> HoverStone
  Ui --> CameraRig
  Ui --> Dialogs["弹窗"]
  Settings["useSettings"] --> Board
  Settings --> Sound["sound.ts"]
  Settings --> Anim["各动画组件"]
```

## 7. 场景结构

```text
Play 页面
├── GameCanvas（<Canvas>）
│   ├── CameraRig        相机 + OrbitControls + 镜头补间
│   ├── 灯光              半球光、主光、轮廓光、Environment + Lightformer
│   ├── 桌面 + ContactShadows
│   ├── Board            盘体 + 盘面贴图
│   ├── Stones           已落棋子 + 退场副本
│   ├── HoverStone、LastMoveMarker、Ripple
│   ├── WinEffect        光带、粒子
│   └── BoardInput       不可见交互平面
├── MatchLayout（DOM）    对局状态、工具栏、走子操作与三层提示
├── AudioDirector        音效调度
└── AiDirector           阶段 9：人机回合调度
```

## 8. 输入处理

1. 指针在交互平面上移动：`worldToPoint` 换算后写入 `hoverPoint`；越界时清空
2. 点击：
   - 指针移动距离超过 6 px（R3F 事件的 `delta`）视为拖动，忽略
   - 对局不在进行中，或正在清盘：忽略（终局时触发状态文字闪烁）
   - 人机模式下的 AI 回合：忽略，并触发状态文字闪烁（阶段 9）
   - 触摸且开启了触屏确认：第一次点击写入 `pendingPoint`，再次点击同一点才落子
   - 否则调用 `useGame.place(point)`
3. 落子被拒且原因为 `occupied`：写入 `rejected`，由对应棋子播放抖动并发出非法音效
4. `OrbitControls` 开始拖动时：中断镜头补间，清空 `pendingPoint`
5. 进入 AI 回合时：清空 `hoverPoint` 与 `pendingPoint`，AI 回合内不写入悬停（阶段 9）

## 9. 动画实现

- **逻辑先行**：store 立即更新，动画从 store 状态派生，不反过来阻塞状态
- **补间方式**：动画对象在挂载或触发时把起始时间记入 ref；`useFrame` 中计算 `p = clamp((now − start) / duration, 0, 1)`，经缓动后直接写入 `position`、`scale`、材质 `opacity` 等
- **退场副本**：`Stones` 记住上一次的落子记录；新记录变短时，把被移除的手放进退场列表，播放完毕后移出；人机一次撤销两手时按 animation.md A7 依次退场
- **胜利演出**：`status` 变为 `won` 时挂载 `WinEffect`，内部按 animation.md 的时间轴推进；到点后打开结果弹窗；跳过即把时间轴推到终点；悔棋导致 `status` 变回 `playing` 时卸载；人机模式下 AI 获胜时使用克制版本
- **AI 落子**：与玩家落子走同一条路径（`useGame.place`），自动获得下落、涟漪、音效；不为 AI 单独写动画
- **减少动效**：`useReducedMotion()` 返回布尔值，各动画组件据此选用 `content/animation.ts` 中的简化参数

## 10. 音效实现

- `sound.ts` 是单例：首次调用时懒创建 AudioContext，提供 `play(name)`；内部按名称合成，所有声音经过一个主音量节点
- 同名音效 50 ms 内只播放一次
- 落子声由棋子落地时刻触发；悔棋、胜利、平局、非法声在对应状态变化后触发
- 阶段 9 增加 `lose`：人机模式下 AI 获胜时由 `AudioDirector` 播放，替代胜利音效
- 音效开关关闭时 `play` 直接返回

## 11. 人机对战

阶段 9 实现，需求与算法见 [modules/ai.md](modules/ai.md)。

### 11.1 引擎

- 入口 `chooseMove({ state, level, seed, budgetMs? }) → { point, stats }`，`stats` 含耗时、搜索深度与节点数，供自对弈统计
- 内部把 `GameState.board` 转为 `Int8Array`（0 空、1 黑、2 白），配合增量评估与 Zobrist 哈希
- 引擎不读时钟以外的任何全局状态；时间通过参数注入，测试中可替换
- 简单、中等难度的函数单独导出，供主线程兜底使用，主线程不引入搜索与算杀代码

### 11.2 Worker 协议

```ts
type HintPosition = { matchId: number; version: number }
type AiRequest = { id: number; state: GameState } & (
  | { purpose: 'move'; level: AiLevel; seed: number }
  | ({ purpose: 'hint' } & HintPosition)
)
type AiResponse =
  | { id: number; ok: true; purpose: 'move'; point: Point; stats: ChooseMoveStats }
  | ({ id: number; ok: true; purpose: 'hint'; hint: GomokuHint | null } & HintPosition)
  | { id: number; ok: false; error: string }
```

- `aiClient` 在第一次人机请求时才创建 Worker，双人模式不会加载
- 同一时刻最多一个进行中的请求；新请求或取消时，如果 Worker 正在计算，直接 `terminate()` 并在下次请求时重建
- 返回结果按 `id` 和用途匹配请求。提示还核对对局、局面版本和玩家回合，电脑落子优先占用 Worker
- Worker 报错或 3 秒内无结果时，电脑落子沿用中等难度兜底，提示显示重试入口

### 11.3 回合调度（`AiDirector`）

1. 订阅 `config`、`status`、`currentPlayer`、`version`、`isClearing` 与对局页的入场状态
2. 当 `isAiTurn` 为真、入场结束且不在清盘中：记下当前 `version`，向 `aiClient` 发起请求，随机种子由 `Math.random` 生成
3. 结果到达后，等到"本回合可落子时刻 + 最短思考时间"（`content/ai.ts`，见 ai.md AI6）再落子
4. 落子前检查：`version` 未变、仍是 AI 回合、`placeStone` 校验通过；任一不满足就丢弃；校验失败按异常处理，走兜底
5. 依赖变化（`version` 变化即代表悔棋、重开或开新对局）或组件卸载时，在副作用清理中取消请求与等待计时
6. 回到对局页时组件重新挂载，若轮到 AI 会重新发起请求

### 11.4 可复现

- 界面中每次请求使用随机种子；单元测试与 `ai:bench` 使用固定种子，相同输入必须得到相同落点
- 高级难度受时间预算影响，固定种子下仍可能因机器速度得到不同深度；测试对高级只断言"落点正确"或"在合法集合内"，计时用例单独放宽

## 12. 性能策略

- 几何体与材质全局共享，只创建一次
- 最多 225 颗棋子，先用独立网格；8.1 测试不达标时，已落定棋子改为 `InstancedMesh`
- 像素比：桌面 `[1, 2]`，手机 `[1, 1.5]`；阴影贴图：桌面 2048，手机 1024
- 每帧逻辑不调用 `setState`
- drei 组件按名称引入，保证可以摇树优化
- 阶段 8 评估 `frameloop="demand"`：静止时停止渲染，动画和镜头移动期间主动 `invalidate`；采用时，AI 思考动画期间也要持续渲染
- AI 计算全部在 Worker 中进行，主线程每回合只收发一次消息；高级难度在手机上超时时缩小候选宽度（10.1）

## 13. 测试策略

| 层 | 工具 | 范围 |
|---|---|---|
| 规则 | Vitest | `src/game` 全部函数，覆盖 rules.md 用例 T1–T26 |
| AI 引擎 | Vitest | `src/ai` 棋型识别、候选点、评分，覆盖 ai.md 用例 AT1–AT12 |
| 难度梯度 | Vitest（`npm run ai:bench`，环境变量开关） | 自对弈胜率、思考时间与搜索深度，不进入日常 `npm run test` |
| 坐标与相机 | Vitest | `src/utils/coords.ts`、`src/utils/camera.ts` |
| store | Vitest | `useGame` 的落子、悔棋、重开与计时；阶段 9 增加配置、版本号、人机悔棋；`sanitizeSettings` 含 `lastMatchConfig` |
| 学棋 | Vitest | `src/learn` 的场面推进与进度解析，覆盖 learn.md 用例 LT1–LT9 |
| 3D、界面与人机调度 | 手动 | 按各模块验收项与兼容矩阵逐条检查，包括悔棋、重开、离开页面后无迟到落子 |

## 14. 外部资源约束

- 不使用 drei `Environment` 的 `preset`（会从 CDN 下载 HDR），改用 `Lightformer` 程序化生成
- 不使用 drei `Text` 的默认字体（会从网络加载）；坐标和手数用 Canvas 绘制成贴图
- 不加载网络字体
- 贴图由程序生成；如需图片素材，放在 `public/` 并确认可商用授权
- AI 引擎与 Worker 随应用一起打包，不从网络加载模型或开局库

## 15. 学棋

阶段 11 实现，课程、棋谱和交互见 [modules/learn.md](modules/learn.md)。

- 内容是静态数据。场面是否走对，只由 `src/learn/session.ts` 用 `placeStone` 判断
- `useLearn` 与 `useGame` 分开。学棋页面不挂 `AiDirector`，不调用 `start` 或 `restart`
- 棋盘复用 `GameCanvas` 的场景。学棋传入着法时，最新一手仍播放下落；首页 `showcase` 不下落
- 对局用的 `BoardInput` 不承接学棋落子。学棋使用 `LearnBoardInput`
- 第二次走错时，`HintMarker` 在可下的交叉点上显示琥珀环；减少动效时环不动画
- 学棋里成五只高亮连线，不挂 `WinEffect`，不打开结果弹窗

## 16. 阶段 12–14 设计约束

五子棋阶段 12 的真机验收已后置。跳棋 P0 使用 `src/checkers` 的纯函数和独立存档，页面按需加载。象棋 P0 使用 `src/xiangqi` 的纯函数和独立存档，页面按需加载，棋盘为 2D。公共界面仍按实际复用点再抽取。

- **输入与棋盘**。指针手势识别和确认流程可共用，棋盘命中检验各自负责。五子棋使用同一套规则驱动 2D、3D、正式对局和练习的合法性检查。学棋额外验证当前题目目标。表现层可替换，已确认着法是盘面的依据。
- **状态**。保存当前对局、课程节点和设置，按棋种、规则版本与内容版本校验。正式对弈、学习、复盘各持有自己的会话。复盘读取不可变的着法序列，恢复时用该棋种的规则重建盘面。AI 异步请求绑定对局标识和着法版本。
- **记录**。可以复用棋谱播放器的步进、跳转和讲解。五子棋记录落点和棋色，跳棋保存起点及一手内每个跳跃落点，象棋保存起止点并可还原吃子和生成中文记谱。先保存各自的合法数据，再适配共享界面。
- **表现**。棋局、练习和回放事件可驱动角色与光效。效果可以取消、静音和简化，也可在 2D 以静态线、轮廓和文字表达。用户操作和状态推进始终可以独立执行。
- **加载与入口**。新增棋种后按需加载其页面、资源和 Worker。首页列出五子棋、跳棋和象棋，三种都可以进入对局或学棋。五子棋首页在 `/gomoku`，对局和学棋路径保持可达。

## 17. 阶段 16 跳棋与象棋人机对战设计

跳棋与象棋分别在各自的规则模块之上实现搜索和 Worker。两种棋共用 `src/utils/boardAiClient.ts` 的请求编号、取消、超时和分批兜底。对局页启停电脑回合，store 对照最新局面验证并提交。存档保存模式与已提交着法，复盘与续局均由规则重放，历史中的重复、限着和停手参与搜索判定。实现细节见[共用设计](modules/board-ai.md)、[跳棋人机设计](modules/checkers-ai.md)和[象棋人机设计](modules/xiangqi-ai.md)。

## 18. 阶段 17 人机对局提示

提示与电脑走棋复用各棋种的规则和 Worker 基础设施。提示发送含当前玩家的完整局面快照、用途、局面版本与请求编号，返回推荐和可核对的棋形信息。五子棋另传对局标识，跳棋和象棋的局面版本在新局、重开及每次已提交的着法变更时递增。跳棋和象棋共用 `src/utils/useBoardHint.ts` 的逐层显示与请求取消逻辑，各自让电脑走棋请求优先占用 Worker。连点时复用该局面已请求或已完成的结果。结果在当前玩家回合且请求仍有效时更新显示状态，实际走棋仍由玩家通过现有入口确认。提示层级与标记只存在当前对局页面内存。失败与清除时机见[需求第 11 节](requirements.md#11-人机对局提示)。

三种棋共用 `MatchSetup` 渲染模式、难度和执子选择，各棋适配层把选项交给自己的 store。`MatchLayout` 接收各棋的棋盘、状态和走子操作，集中渲染提示的三层按钮、临时禁用、等待、计算和失败文案。提示理由与标记由各棋提供。

## 19. 阶段 18 背景音乐

`BackgroundMusic` 在路由内容之外挂载，复用同一个 `HTMLAudioElement`，切换路由时继续播放。`src/content/music.ts` 把曲目标识、名称和作者映射到本地 MP3 地址。播放器使用独立的 `board-games:music` 存储键，只记录选曲和播放偏好。对局音效仍使用各棋种原有的设置与 Web Audio。
