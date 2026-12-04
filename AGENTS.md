# AGENTS.md · 五子棋

网页端 3D 五子棋。支持本地双人对战与人机对战（简单、中等、高级），先连成五子的一方获胜。

## 技术栈

Vite、React、TypeScript、zustand、react-router-dom、Tailwind、three、@react-three/fiber、@react-three/drei。版本以 `package.json` 为准。页面路由从 `react-router-dom` 引入，路由表在 `src/routers/index.tsx`。

## 常用命令

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test
npm run ai:bench
npm run preview
```

## 目录

- `docs/` — 需求、模块、任务、进度、架构
- `src/routers` — 路由表
- `src/pages` — 路由页面
- `src/components` — 可复用组件，由 `index.ts` 统一导出
- `src/stores` — zustand store，一个文件一份
- `src/utils` — 工具函数，由 `index.ts` 统一导出
- `src/game` — 五子棋棋盘状态与胜负判定
- `src/checkers` — 六角星跳棋规则、选子和对局存档，不依赖 React
- `src/xiangqi` — 中国象棋家庭规则、中文记谱、选子和对局存档，不依赖 React
- `src/ai` — 人机对战引擎，可在 Web Worker 与测试中运行
- `src/learn` — 学棋场面推进（阶段 11，见 `docs/modules/learn.md`）
- `src/content` — 棋盘尺寸、课程和棋谱等静态内容
- `.cursor/rules` — Cursor 规则

## 开发顺序

先读：`docs/requirements.md` → `docs/modules/README.md` → `docs/tasks.md` → `docs/progress.md` → `docs/architecture.md`。

## 第一版范围

以 `docs/requirements.md` 功能清单中的 P0、P1 为准：3D 棋盘与棋子、自由规则判定（无禁手，长连也算胜）、悔棋与重开、落子与胜利动画、音效、首页与设置、人机对战（三档难度，AI 在 Web Worker 中本地计算）。不做联网、账号和禁手。学棋（阶段 11，L1–L6）另计，不纳入第一版发布标准。

## 进度与 Git

- 完成任务后更新 `docs/progress.md`
- 没有用户明确要求，不要提交或推送
