import { createCampCue, createCue, createRoute, playTravel } from './motion/board-motion.js'

const svgNamespace = 'http://www.w3.org/2000/svg'

function centeredGraphic(element, href, { x, y }, size) {
  const graphic = document.createElementNS(svgNamespace, element)
  graphic.setAttribute('href', href)
  graphic.setAttribute('x', x - size / 2)
  graphic.setAttribute('y', y - size / 2)
  graphic.setAttribute('width', size)
  graphic.setAttribute('height', size)
  return graphic
}

function makeControls(section, scenes, show) {
  const controls = section.querySelector('[data-controls]')
  let current = null
  function select(button, scene) {
    current?.setAttribute('aria-pressed', 'false')
    current = button
    current.setAttribute('aria-pressed', 'true')
    show(scene)
  }
  for (const scene of scenes) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = scene.label
    button.setAttribute('aria-pressed', 'false')
    button.addEventListener('click', () => select(button, scene))
    controls.append(button)
    if (!current) select(button, scene)
  }
}

function makeBoard(section, { unit, pieceSize, pieceUrl, marker }) {
  const layer = (name) => section.querySelector(`[data-layer="${name}"]`)
  const under = layer('under')
  const pieces = layer('pieces')
  const over = layer('over')
  const caption = section.querySelector('[role="status"]')
  let travel = null
  let version = 0
  return (scene) => {
    const currentVersion = ++version
    travel?.cancel()
    for (const group of [under, pieces, over]) group.replaceChildren()
    caption.textContent = scene.caption

    if (scene.route) {
      const { points, kind } = scene.route
      under.append(createRoute(points, { unit, kind, trace: true }))
    }
    for (const [name, point] of scene.markers ?? []) over.append(marker(name, point))
    for (const [file, point] of scene.pieces) {
      pieces.append(centeredGraphic('image', pieceUrl(file), point, pieceSize))
    }
    function showCues() {
      if (currentVersion !== version) return
      if (scene.camp) over.append(createCampCue(scene.camp, { unit }))
      for (const [kind, point] of scene.cues ?? []) over.append(createCue(kind, point, { unit }))
    }

    travel = null
    if (scene.travel) {
      const { points, file, hop } = scene.travel
      const final = centeredGraphic('image', pieceUrl(file), points.at(-1), pieceSize)
      pieces.append(final)
      travel = playTravel(over, { points, pieceUrl: pieceUrl(file), unit, size: pieceSize, hop })
      if (travel) {
        final.style.visibility = 'hidden'
        travel.finished.then(() => {
          final.style.visibility = ''
          showCues()
        })
        return
      }
    }
    showCues()
  }
}

async function initCheckers() {
  const section = document.querySelector('#checkers')
  try {
    const response = await fetch('./chinese-checkers/board-layout.json')
    if (!response.ok) throw new Error(`棋盘坐标资源返回 ${response.status}`)
    const layout = await response.json()
    const byId = new Map(layout.holes.map((hole) => [hole.id, hole]))
    const at = (q, r) => byId.get(`q${q}r${r}`)
    const jade = (q, r) => ['jade', at(q, r)]
    const coral = (q, r) => ['coral', at(q, r)]
    const setup = layout.holes
      .filter(({ region }) => region === 'north' || region === 'south')
      .map((point) => [layout.regions[point.region].piece, point])
    const northCamp = layout.regions.north.outline.map(([x, y]) => ({ x, y }))
    const travel = (points, hop) => ({ points, file: 'coral', hop })
    const single = [at(-2, 0), at(0, 0)]
    const chain = [...single, at(0, -2)]
    const entry = [at(2, -4), at(2, -5)]
    const step = [at(-1, 1), at(-1, 0)]
    const finalCamp = setup.filter(([file, point]) => file === 'jade' && point !== entry[1])
      .map(([, point]) => ['coral', point])

    makeControls(section, [
      { label: '开局', caption: '121 孔棋盘。上营与下营各 10 子，棋子以颜色和圆点、菱形区分。', pieces: setup },
      {
        label: '单步', caption: '珊瑚子走到相邻空孔。空心轮廓和实心圆点展示预选与普通落孔。',
        pieces: [jade(0, -1)], markers: [['last-origin', step[0]], ['move', step[1]]],
        route: { points: step, kind: 'step' }, travel: travel(step, false), cues: [['landing', step[1]]],
      },
      {
        label: '单跳', caption: '跳过相邻的翡翠子，落在后方空孔。被跳过的棋子留在原位。',
        pieces: [jade(-1, 0)], markers: [['jump', single[1]]],
        route: { points: single, kind: 'hop' }, travel: travel(single, true), cues: [['landing', single[1]]],
      },
      {
        label: '连跳', caption: '同一颗棋子依次完成两跳，数字标记经过的顺序。',
        pieces: [jade(-1, 0), coral(0, -1)], markers: [['last-origin', chain[0]], ['last-end', chain[2]]],
        route: { points: chain, kind: 'hop' }, travel: travel(chain, true), cues: [['landing', chain[2]]],
      },
      {
        label: '进营', caption: '一颗珊瑚子进入对面的目标营，边界留下轻波纹。',
        pieces: [coral(3, -5)], camp: northCamp, travel: travel(entry, false), cues: [['camp', entry[1]]],
      },
      {
        label: '十子入营', caption: '第十颗珊瑚子进入目标营，显示获胜反馈。',
        pieces: [...finalCamp, ...layout.holes.filter(({ r, region }) => region === 'center' && [2, 3].includes(r)).slice(0, 10).map((point) => ['jade', point])],
        camp: northCamp, travel: travel(entry, false), cues: [['result', entry[1]]],
      },
    ], makeBoard(section, {
      unit: layout.pitch,
      pieceSize: layout.pieceSize,
      pieceUrl: (file) => `./chinese-checkers/piece-${file}.svg`,
      marker: (name, point) => centeredGraphic('use', `./chinese-checkers/markers.svg#${name}`, point, layout.markerSize),
    }))
  } catch (error) {
    section.querySelector('[role="status"]').textContent = '跳棋棋盘示例加载失败，请通过项目的 Vite 服务器打开此页。'
    console.error(error)
  }
}

function initXiangqi() {
  const section = document.querySelector('#xiangqi')
  const at = (x, y) => ({ x: 56 + 56 * x, y: 60 + 56 * y })
  const red = (kind, x, y) => [`red-${kind}`, at(x, y)]
  const black = (kind, x, y) => [`black-${kind}`, at(x, y)]
  const kings = [black('general', 4, 0), red('general', 4, 9)]
  const shield = red('soldier', 4, 6)
  const home = ['chariot', 'horse', 'elephant', 'advisor', 'general', 'advisor', 'elephant', 'horse', 'chariot']
  const setup = [
    ...home.flatMap((kind, x) => [black(kind, x, 0), red(kind, x, 9)]),
    ...[1, 7].flatMap((x) => [black('cannon', x, 2), red('cannon', x, 7)]),
    ...[0, 2, 4, 6, 8].flatMap((x) => [black('soldier', x, 3), red('soldier', x, 6)]),
  ]
  const rookTravel = (points) => ({ points, file: 'red-chariot' })
  const move = [at(0, 9), at(0, 8)]
  const capture = [at(0, 8), at(0, 4)]
  const check = [at(2, 2), at(4, 2)]
  const defense = [at(0, 6), at(4, 6)]
  makeControls(section, [
    { label: '开局', caption: '32 子标准开局。红方连续圆环，黑方分段圆环。', pieces: setup },
    {
      label: '走子', caption: '红车直走一步。回放标记留下起点与终点。',
      pieces: setup.filter((_, index) => index !== 1), markers: [['last-origin', move[0]], ['last-destination', move[1]]],
      route: { points: move, kind: 'last-move' }, travel: rookTravel(move),
    },
    {
      label: '吃子', caption: '红车吃掉目标点上的黑卒，边框保留在吃子处。',
      pieces: [...kings, shield], route: { points: capture, kind: 'last-move' },
      travel: rookTravel(capture), cues: [['capture', capture[1]]],
    },
    {
      label: '将军', caption: '红车走到中路将军，边框标出受将的黑将。',
      pieces: [...kings, shield], travel: rookTravel(check), cues: [['check', at(4, 0)]],
    },
    {
      label: '马腿', caption: '红马要先向前一步，马腿处有子，这个方向被挡住。',
      pieces: [...kings, shield, red('horse', 1, 9), red('cannon', 1, 8)],
      route: { points: [at(1, 9), at(1, 8), at(2, 7)], kind: 'horse-leg' },
      markers: [['teaching-obstacle', at(1, 8)]],
    },
    {
      label: '炮架', caption: '红炮沿直线隔一枚棋子吃黑炮。教学标记描出炮架。',
      pieces: [...kings, shield, red('cannon', 1, 7), red('soldier', 1, 5), black('cannon', 1, 2)],
      route: { points: [at(1, 7), at(1, 5), at(1, 2)], kind: 'cannon-screen' },
      markers: [['teaching-obstacle', at(1, 5)], ['legal-capture', at(1, 2)]],
    },
    {
      label: '应将', caption: '红车走到中路，挡住将军的黑车。',
      pieces: [...kings, black('chariot', 4, 3)],
      route: { points: defense, kind: 'defense' }, travel: rookTravel(defense),
    },
    {
      label: '将死', caption: '黑将受攻击且无合法着法，显示终局标记。',
      pieces: [...kings, red('chariot', 4, 1), red('chariot', 4, 3), red('horse', 2, 2), red('horse', 6, 2)],
      cues: [['result', at(4, 0)]],
    },
  ], makeBoard(section, {
    unit: 56,
    pieceSize: 52,
    pieceUrl: (file) => `./xiangqi/pieces/${file}.svg`,
    marker: (name, point) => centeredGraphic('image', `./xiangqi/markers/${name}.svg`, point, 56),
  }))
}

function initCoaches() {
  const section = document.querySelector('#coaches')
  const poses = [
    { label: '静止' },
    { label: '挥手', event: 'welcome', pose: 'welcome' },
    { label: '指点', event: 'guide', pose: 'guide' },
    { label: '点头', event: 'correct', pose: 'correct' },
    { label: '再试一次', event: 'retry' },
    { label: '鼓励', event: 'encourage', pose: 'welcome' },
    { label: '庆祝', event: 'celebrate', pose: 'celebrate' },
  ]
  makeControls(section, poses, ({ event, pose }) => {
    for (const figure of section.querySelectorAll('[data-character]')) {
      const { character } = figure.dataset
      const portrait = figure.querySelector('.portrait')
      const img = portrait.querySelector('img').cloneNode(false)
      img.src = pose ? `./coaches/${character}-${pose}.webp` : `../characters/${character}.webp`
      if (event) img.dataset.coach = event
      else delete img.dataset.coach
      portrait.replaceChildren(img)
      if (event === 'celebrate') {
        const stars = document.createElement('span')
        stars.className = 'bgm-celebration bgm-motion-only'
        stars.setAttribute('aria-hidden', 'true')
        portrait.append(stars)
      }
    }
  })
}

document.querySelector('#motion').addEventListener('change', ({ target }) => {
  const { documentElement } = document
  delete documentElement.dataset.effects
  delete documentElement.dataset.motion
  if (target.value === 'off') documentElement.dataset.effects = 'off'
  else if (target.value !== 'system') documentElement.dataset.motion = target.value
})

void initCheckers()
initXiangqi()
initCoaches()
