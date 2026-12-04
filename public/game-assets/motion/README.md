# 跳棋与象棋的动效资源

`board-motion.css` 提供编号路径、棋盘轮廓、局部光纹和角色动作。`board-motion.js` 使用调用者给出的坐标生成 SVG 图层，也可播放一次走子或连跳。两份资源可从应用的 `BASE_URL` 下按需加载。

## 棋盘坐标

所有点使用 `{ x, y }`，数值与棋盘 SVG 的 `viewBox` 相同。`unit` 是相邻孔或交叉点的间距。`routeLayer` 放在棋子下面，`cueLayer` 放在棋子上方，界面的键盘焦点框放在最上面。视角翻转时使用与棋子相同的坐标映射，确保起终点和提示位置一致。

```js
import { createRoute, createCue, createCampCue, playTravel } from './board-motion.js'

const points = [{ x: 60, y: 120 }, { x: 120, y: 120 }, { x: 150, y: 68 }]
const unit = 30
const route = createRoute(points, { unit, kind: 'hop' })
routeLayer.replaceChildren(route)

// 确认后，调用者先提交整手，再播放临时棋子。
const travel = playTravel(cueLayer, { points, pieceUrl, unit, hop: true })
await travel?.finished
cueLayer.append(createCue('landing', points.at(-1), { unit }))
```

`playTravel()` 只在允许动画时返回播放句柄。`cancel()` 会立即清理临时图像，`finished` 在完成或取消后兑现。若续接落孔或进营光纹，使用调用者的着法版本检查当前事件，避免悔棋、重开、跳过或离场后显示旧反馈。结果、棋盘与可操作区域在规则提交后即可使用。连跳可以把整串路径交给 `playTravel()`，逐跳回放只传当前段的两个点。普通走子传 `hop: false`。传入本地棋子图片的 URL，`size` 为图片在棋盘上的视图尺寸。

## 事件和标记

| 棋种与时机 | 资源 | 减少动效时 |
|---|---|---|
| 跳棋普通一步 | `createRoute(points, { unit, kind: 'step' })`、`playTravel()` | 保留虚线路径和落点轮廓 |
| 跳棋单跳、连跳、逐跳回放 | `createRoute(points, { unit, kind: 'hop' })`、启用 `playTravel()` 的 `hop` 参数、`createCue('landing', point, { unit })` | 保留每段的编号弧线与落孔轮廓 |
| 跳棋进营 | `createCampCue(corners, { unit })`，按顺序传入营地外沿的三个顶点 | 保留营地轮廓和界面原有的入营计数 |
| 象棋走子和回放 | `playTravel()`、`createRoute(points, { unit, kind: 'last-move' })` | 棋子立即显示到达位置，保留最近一着标记 |
| 象棋吃子 | `createCue('capture', point, { unit })` | 保留虚线角标和文字说明 |
| 象棋将军 | `createCue('check', generalPoint, { unit })` | 保留实线角标和受将方文字 |
| 象棋马腿、炮架、应将 | `createRoute(points, { unit, kind: 'horse-leg' \| 'cannon-screen' \| 'defense', trace: true })` | 保留线段和阻挡点轮廓 |
| 完成课、十子全部进营、将死或困毙 | `createCue('result', point, { unit })` 与庆祝姿态 | 保留结果轮廓、完成印记或结算文字 |

象棋课内路径由课程传入实际经过的点。马腿与炮架默认突出 `points[1]`，也可以传 `{ focus: { x, y } }` 指定需要描边的点。正式对局中，普通走子使用棋子位移与最近一着标记，吃子、将军和终局才触发对应棋盘反馈。两种棋的平局可仅用文字结算。

## 角色和设置

给本地角色图片加 `class="bgm-coach"` 和对应的 `data-coach`。`welcome` 为挥手姿态的轻摆，`guide` 为指点姿态的前倾，`correct` 为点头，`retry` 为倾头，`encourage` 为轻轻抬起，`celebrate` 为庆祝一跳。静态姿态使用 `idle`。同一动作再次出现时可重新挂载图片。庆祝时可在同一定位容器添加 `<span class="bgm-celebration bgm-motion-only" aria-hidden="true"></span>` 作为盘外星光。

- 现有 `MotionSync` 在 `<html>` 写入 `data-motion="reduce"` 或 `"full"`。独立页面未写入时使用系统 `prefers-reduced-motion`。
- 容器写入 `data-effects="off"` 可停止路径光线、光纹、位移和角色动画，保留路线、棋盘轮廓与头像自身。使用 `data-presentation="simple"` 时也隐藏角色图片。角色文字由界面单独渲染。
- 特效元素使用 `aria-hidden` 且不接收指针。走棋原因、当前方、入营数量、受将方和结算结果由对局或教学界面提供。撤销、重开、跳过演出和切换棋局时清空相关装饰图层并取消当前播放。
