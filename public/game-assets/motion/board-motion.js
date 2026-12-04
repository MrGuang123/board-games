const SVG_NS = 'http://www.w3.org/2000/svg'
const routeKinds = new Set(['hop', 'step', 'horse-leg', 'cannon-screen', 'defense', 'last-move'])
const cueKinds = new Set(['landing', 'camp', 'capture', 'check', 'result'])

function svg(name, attributes) {
  const element = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

function decoration(name, attributes) {
  return svg(name, { ...attributes, 'aria-hidden': 'true', focusable: 'false' })
}

function lineSegment(from, to, unit, hop, side = 1) {
  if (!hop) return { path: `M ${from.x} ${from.y} L ${to.x} ${to.y}` }

  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const bend = Math.min(unit * .8, distance * .42)
  const normalX = distance ? side * dy / distance : 0
  const normalY = distance ? -side * dx / distance : 0
  const controlX = midX + normalX * bend
  const controlY = midY + normalY * bend
  return {
    path: `M ${from.x} ${from.y} Q ${controlX} ${controlY} ${to.x} ${to.y}`,
    label: { x: midX + normalX * bend * .72, y: midY + normalY * bend * .72 },
  }
}

/** Create a static route in the board's SVG units. Mount it beneath the pieces. */
export function createRoute(points, { unit, kind = 'hop', focus, trace = false } = {}) {
  if (!routeKinds.has(kind)) throw new RangeError(`Unknown route kind: ${kind}`)
  if (!(unit > 0)) throw new RangeError('The distance between intersections must be positive.')

  const route = decoration('g', { class: 'bgm-layer bgm-route', 'data-route': kind })
  const labels = svg('g', { class: 'bgm-route-labels' })
  const labelPositions = []
  const isHop = kind === 'hop'
  function labelClearance({ x, y }) {
    return Math.min(...labelPositions.map((other) => Math.hypot(x - other.x, y - other.y)))
  }

  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1]
    const to = points[index]
    let segment = lineSegment(from, to, unit, isHop)
    if (segment.label) {
      const clearance = labelClearance(segment.label)
      if (clearance < unit * .68) {
        // A turn can put two numbered arcs in the same triangular gap.
        const opposite = lineSegment(from, to, unit, true, -1)
        if (labelClearance(opposite.label) > clearance) segment = opposite
      }
    }
    const { path, label } = segment
    const edge = svg('path', { d: path, class: 'bgm-route-edge', 'stroke-width': unit * .12 })
    const line = svg('path', { d: path, class: 'bgm-route-line', 'stroke-width': unit * .055 })
    if (kind === 'step' || kind === 'horse-leg') {
      line.setAttribute('stroke-dasharray', `${unit * .15} ${unit * .13}`)
    }
    route.append(edge, line)
    if (trace) route.append(svg('path', {
      d: path, class: 'bgm-route-trace bgm-motion-only', pathLength: 1, 'stroke-width': unit * .05,
    }))

    if (label) {
      labelPositions.push(label)
      const disk = svg('circle', {
        cx: label.x, cy: label.y, r: unit * .32,
        class: 'bgm-route-number-back', 'stroke-width': unit * .035,
      })
      const number = svg('text', {
        x: label.x, y: label.y, 'font-size': unit * (index < 100 ? .47 : .36), class: 'bgm-route-number',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
      })
      number.textContent = String(index)
      labels.append(disk, number)
    }
  }

  const waypoint = focus ?? (kind === 'horse-leg' || kind === 'cannon-screen' ? points[1] : undefined)
  if (waypoint) {
    const { x, y } = waypoint
    const radius = unit * .43
    const marker = kind === 'horse-leg'
      ? svg('path', { d: `M ${x} ${y - radius} L ${x + radius} ${y} L ${x} ${y + radius} L ${x - radius} ${y} Z` })
      : svg('rect', { x: x - radius, y: y - radius, width: radius * 2, height: radius * 2, rx: unit * .1 })
    marker.setAttribute('class', 'bgm-route-focus')
    marker.setAttribute('stroke-width', unit * .06)
    route.append(marker)
  }

  route.append(labels)
  return route
}

/** Create a persistent outline and a short pulse. Mount it in the feedback layer. */
export function createCue(kind, { x, y }, { unit, radius = unit * .46, pulse = true } = {}) {
  if (!cueKinds.has(kind)) throw new RangeError(`Unknown feedback kind: ${kind}`)
  if (!(unit > 0 && radius > 0)) throw new RangeError('The feedback size must be positive.')

  const cue = decoration('g', {
    class: 'bgm-layer bgm-cue', 'data-cue': kind, transform: `translate(${x} ${y})`,
  })
  const strokeWidth = unit * .06
  const circle = (className, r) => svg('circle', { r, class: className, 'stroke-width': strokeWidth })
  if (kind === 'check' || kind === 'capture') {
    const r = radius
    const short = r * .46
    const corners = `M ${-r} ${-short} V ${-r} H ${-short} M ${short} ${-r} H ${r} V ${-short} M ${r} ${short} V ${r} H ${short} M ${-short} ${r} H ${-r} V ${short}`
    const outline = svg('path', { d: corners, class: 'bgm-cue-outline', 'stroke-width': strokeWidth })
    if (kind === 'capture') outline.setAttribute('stroke-dasharray', `${unit * .12} ${unit * .08}`)
    cue.append(outline)
  } else {
    const outline = circle('bgm-cue-outline', radius)
    if (kind === 'camp') outline.setAttribute('stroke-dasharray', `${unit * .18} ${unit * .14}`)
    cue.append(outline)
  }
  if (kind === 'result') cue.append(circle('bgm-cue-outline', radius + unit * .14))
  if (pulse) cue.append(circle('bgm-cue-pulse bgm-motion-only', radius))
  return cue
}

/** Follow a triangular camp boundary with a short outward ripple. */
export function createCampCue(corners, { unit, pulse = true }) {
  if (corners.length !== 3 || !(unit > 0)) throw new RangeError('A camp needs three corners and a positive grid size.')
  const cue = decoration('g', { class: 'bgm-layer bgm-cue', 'data-cue': 'camp' })
  const points = corners.map(({ x, y }) => `${x},${y}`).join(' ')
  cue.append(svg('polygon', { points, class: 'bgm-cue-outline', 'stroke-width': unit * .06 }))
  if (pulse) cue.append(svg('polygon', {
    points, class: 'bgm-cue-pulse bgm-motion-only', 'stroke-width': unit * .07,
  }))
  return cue
}

function canAnimate(layer, systemMotion) {
  if (layer.closest('[data-effects="off"], [data-presentation="simple"]')) return false
  const mode = layer.ownerDocument.documentElement.dataset.motion
  return mode === 'full' || (mode !== 'reduce' && !systemMotion.matches)
}

/** Animate a temporary SVG image after state is committed. The caller owns the real piece. */
export function playTravel(layer, { points, pieceUrl, unit, size = unit * .72, hop = false }) {
  if (!(unit > 0 && size > 0)) throw new RangeError('The piece and grid size must be positive.')
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
  if (points.length < 2 || !canAnimate(layer, systemMotion)) return null

  const piece = decoration('image', {
    href: pieceUrl, class: 'bgm-layer bgm-motion-only', width: size, height: size,
  })
  const segmentCount = points.length - 1
  const total = hop ? Math.min(270 * segmentCount, 900) : 190
  let frame = 0
  let start
  let resolveFinished
  const finished = new Promise((resolve) => { resolveFinished = resolve })

  function stop() {
    cancelAnimationFrame(frame)
    piece.remove()
    resolveFinished()
  }

  function place(x, y) {
    piece.setAttribute('x', x - size / 2)
    piece.setAttribute('y', y - size / 2)
  }

  function render(now) {
    if (!layer.isConnected || !canAnimate(layer, systemMotion)) return stop()
    start ??= now
    const position = (now - start) * segmentCount / total
    if (position >= segmentCount) return stop()

    const segment = Math.floor(position)
    const from = points[segment]
    const to = points[segment + 1]
    const p = position - segment
    const progress = p * p * (3 - 2 * p)
    const lift = hop ? unit * 1.68 * p * (1 - p) : 0
    place(from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress - lift)
    frame = requestAnimationFrame(render)
  }

  place(points[0].x, points[0].y)
  layer.append(piece)
  frame = requestAnimationFrame(render)
  return { cancel: stop, finished }
}
