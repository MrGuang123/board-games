# 跳棋与象棋素材

素材位于 [public/game-assets](../public/game-assets)，随 Vite 发布。运行 `npm run dev` 后打开 [素材预览](http://localhost:5173/game-assets/preview.html)。预览里的按钮播放对应示例，动效设置可切换完整、减少动效和关闭增强效果。

正式页面接入时，将文件路径相对于 `import.meta.env.BASE_URL` 解析。封面用于棋类入口。棋盘、棋子、文字和可点按区域使用各自的图层，便于按场景更新、键盘聚焦和读屏反馈。

## 六角星跳棋

| 素材 | 用法 |
|---|---|
| [棋盘](../public/game-assets/chinese-checkers/board.svg) | 俯视木盘，中央 61 孔，六营各 10 孔。上方翡翠出发营为圆点，下方珊瑚出发营为菱形。 |
| [孔位与营地](../public/game-assets/chinese-checkers/board-layout.json) | `viewBox` 为 `0 0 640 640`，相邻孔间距为 40。每孔存稳定的 `id`、轴坐标 `q/r`、投影 `x/y` 和所属区域。按 `outline` 绘制营地轮廓与进营波纹。行棋方的目标营为对方的出发营。 |
| [翡翠圆点子](../public/game-assets/chinese-checkers/piece-jade.svg)和[珊瑚菱形子](../public/game-assets/chinese-checkers/piece-coral.svg) | 以孔为中心放置，建议图像宽高各 33 个 SVG 单位。 |
| [静态标记](../public/game-assets/chinese-checkers/markers.svg) | 用 `<use>` 引用 `#move`（单步）、`#jump`（跳跃）、`#selected`、`#focus`、`#preview`、`#last-origin`、`#last-end`、`#hint`。以孔为中心放置，宽高各 40 个 SVG 单位。 |
| [入口插画](../public/game-assets/chinese-checkers/cover.webp) | 1000×562 WebP，中央主体也适合方形裁切。 |

连跳弧线和编号按当前预览路径绘制。确认后用同一组孔坐标表现棋子的连续弹跳、末跳光环和进营波纹。逐跳回放可复用当前段；减少动效时保留编号、弧线、落点轮廓和入营计数。

## 中国象棋

| 素材 | 用法 |
|---|---|
| [棋盘](../public/game-assets/xiangqi/board.svg) | `viewBox` 为 `0 0 560 624`，包含九路十线、90 个交叉点、河界、双九宫和炮位／兵位标记。黑上红下，从左上角开始以 `x = 56 + 56 × 列`、`y = 60 + 56 × 行` 映射零起点坐标。翻转时重映射动态棋子及交叉点，河界文字可保持直立。 |
| [14 枚棋子](../public/game-assets/xiangqi/pieces) | 红方字形为「帥仕相馬車炮兵」，黑方为「將士象馬車炮卒」。棋子字为自绘路径。红方连续圆环，黑方分段圆环。每张以 `(32, 32)` 为中心，建议在棋盘上铺 52×52 个 SVG 单位。 |
| [静态标记](../public/game-assets/xiangqi/markers) | `legal-move`（圆点）、`legal-capture`（边框）、`selected`、`preview`、`keyboard-focus`、`last-origin`、`last-destination`、`in-check`、`teaching-obstacle`。建议以交叉点为中心铺 56×56 个 SVG 单位。 |
| [入口插画](../public/game-assets/xiangqi/cover.webp) | 1000×562 WebP，中央主体也适合方形裁切。 |

正式对局以棋子移动与最近一着标记表现普通走子，吃子、将军和胜负可显示短促的局部反馈。学棋的马腿、炮架和应将线路按示例着法的实际坐标绘制。将死与困毙使用结果轮廓配合各自的结算文字，和棋可以直接用文字说明。

## 两种棋共用的角色和动效

| 素材 | 用法 |
|---|---|
| [团团和栗栗的静止头像](../public/characters) | 沿用五子棋的两名原创角色。 |
| [角色动作图](../public/game-assets/coaches) | 两名角色各有挥手 `welcome`、指点 `guide`、点头 `correct` 和庆祝 `celebrate`，共 8 张 320×320 透明 WebP。再试一次使用静止头像加倾头，鼓励使用挥手姿态加轻抬。角色和庆祝星光放在棋盘外。 |
| [局部动画与静态回退](../public/game-assets/motion/README.md) | 模块按当前棋盘坐标绘制路线、棋子位移、落点与营地反馈。样式提供短促光纹、角色动作和静态降级。装饰图层不接收点按。走棋、常驻文字、结算和下一步由对局或教学页面独立更新。 |

首次显示可只加载静止头像，按事件加载动作图。角色、光效或动画关闭时，保留可读文字、棋盘标记和正确的最终位置。声音可延续现有 [Web Audio 合成方式](modules/animation.md#音效a14)。

## 素材来源和生成提示

两张入口图和两张角色动作拼图使用内置 ImageGen 生成。角色以仓库中原有团团、栗栗的透明头像为参考，输出按四格拆分并对齐，供页面独立加载。棋盘、棋子、标记、坐标与动效资源由项目绘制或编写，发布时可离线使用。

<details>
<summary>团团动作图</summary>

> Use case: illustration-story. Asset type: production animation sprite sheet for a Chinese children's board game coach. Use the supplied original portrait as the exact character identity reference for Tuan Tuan. Keep the rounded ink-brown owl, charcoal walnut layered feathers, amber eyes, stout low silhouette, and a single gold five-point star embedded in his chest. Render one square 2 by 2 sheet with exactly four separate full-body poses, each fully contained inside and centered in its own quadrant, consistent height about 72% of each cell, ample empty transparent margins left and right and between quadrants. TOP LEFT: friendly hello, small wave, open smile. TOP RIGHT: attentive teaching, one limb clearly gesturing sideways toward an imaginary lesson just off frame, eyes looking in that direction. BOTTOM LEFT: gentle approving nod, head dipped slightly, eyes softly closed and relaxed smile. BOTTOM RIGHT: joyful celebration, both limbs lifted, happy open smile, both feet visible. Same character, body proportions, material, lighting, eye color, markings and front three-quarter camera across all cells and as the reference. Hand-carved wood grain, polished gentle warm lighting, crisp readable at small avatar sizes. Transparent alpha, no checkerboard painted in, no scene or prop, no glow or particles, no ground or external shadow, no text, no cell lines, no watermark.

</details>

<details>
<summary>栗栗动作图</summary>

> Use case: illustration-story. Asset type: production animation sprite sheet for a Chinese children's board game coach. Use the supplied original portrait as the exact character identity reference for Lili. Keep the hand-carved honey-and-ivory squirrel, large amber eyes, cream muzzle, amber scarf, and a single large curled sculpted tail behind her. Render one square 2 by 2 sheet with exactly four separate full-body poses, each fully contained inside and centered in its own quadrant, consistent height about 72% of each cell, ample empty transparent margins left and right and between quadrants. TOP LEFT: friendly hello, small wave, open smile. TOP RIGHT: attentive teaching, one limb clearly gesturing sideways toward an imaginary lesson just off frame, eyes looking in that direction. BOTTOM LEFT: gentle approving nod, head dipped slightly, eyes softly closed and relaxed smile. BOTTOM RIGHT: joyful celebration, both limbs lifted, happy open smile, both feet visible. Same character, body proportions, material, lighting, eye color, markings and front three-quarter camera across all cells and as the reference. Hand-carved wood grain, polished gentle warm lighting, crisp readable at small avatar sizes. Transparent alpha, no checkerboard painted in, no scene or prop, no glow or particles, no ground or external shadow, no text, no cell lines, no watermark.

</details>

<details>
<summary>跳棋入口插画</summary>

> Use case: stylized-concept. Asset type: horizontal cover illustration for the Chinese Checkers entry in a Chinese family board game collection. Create an original editorial still life of four handcrafted Chinese Checkers pegs, coral-orange and jade-teal stained wood, on the cropped edge of a honey-colored six-point star wooden Chinese Checkers board. Three-quarter tabletop camera, dark walnut background at the edges, tactile satin wood and soft warm light, playful precision. Show only one cropped triangular corner with small conical peg holes and a few loose pegs; the playable layout and whole star are intentionally outside the shot. Keep principal pegs clustered within the central 55% of the frame so it also crops to a square. Portrait pieces have short rounded handles and broad circular bases, no draughts discs, no glass marbles. No people, characters, lettering, grids, logos, UI, text or watermarks. Wide composition.

</details>

<details>
<summary>象棋入口插画</summary>

> Use case: stylized-concept. Asset type: horizontal cover illustration for the Chinese Xiangqi entry in a Chinese family board game collection. Create an original editorial still life of two round, flat Chinese chess discs, creamy ivory wood faces, one with carved vermilion double-ring ornament and one with a charcoal ring ornament. Place in front of a cropped corner of a honey-colored Chinese chess board, subtle fine straight incisions visible, with the rest of the board outside the shot. For complete accuracy place the camera so each disc is turned slightly away and use clean plain undecorated centers, no characters or illegible lettering. Both discs prominent in the middle 55% of frame, one rests nearly flat and one tilted on edge. Dark walnut at the edges, tactile satin wood with warm soft lighting, clean bold silhouette in a thumbnail, three-quarter tabletop view. No figures, chess figures, chess cubes, UI, logo, lettering or watermark. Wide composition.

</details>

