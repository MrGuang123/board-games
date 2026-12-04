import layout from '../../public/game-assets/chinese-checkers/board-layout.json' with { type: 'json' }
import type { Region } from '@/checkers/types'

export type Hole = {
  id: string
  q: number
  r: number
  x: number
  y: number
  region: Region
}

const REGION_LIST: Region[] = ['center', 'north', 'northeast', 'southeast', 'south', 'southwest', 'northwest']

function isRegion(value: string): value is Region {
  return REGION_LIST.includes(value as Region)
}

export const HOLES: Hole[] = layout.holes.map((hole) => {
  if (!isRegion(hole.region)) throw new Error(`未知区域 ${hole.region}`)
  return { id: hole.id, q: hole.q, r: hole.r, x: hole.x, y: hole.y, region: hole.region }
})

const BY_ID = new Map(HOLES.map((hole) => [hole.id, hole]))
const BY_AXIAL = new Map(HOLES.map((hole) => [`${hole.q},${hole.r}`, hole]))

export const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const

export const DIR_NAME: Record<string, string> = {
  '1,0': '向右',
  '-1,0': '向左',
  '1,-1': '向右上',
  '0,-1': '向左上',
  '-1,1': '向左下',
  '0,1': '向右下',
}

export const REGION_NAME: Record<Region, string> = {
  center: '棋盘中央',
  north: '上方营地',
  south: '下方营地',
  northeast: '右上角空营地',
  southeast: '右下角空营地',
  southwest: '左下角空营地',
  northwest: '左上角空营地',
}

const OUTLINES = new Map<Region, string>()
for (const region of REGION_LIST) {
  const outline = layout.regions[region]?.outline
  if (outline) OUTLINES.set(region, outline.map(([x, y]) => `${x},${y}`).join(' '))
}

export function isHole(id: string): boolean {
  return BY_ID.has(id)
}

export function hole(id: string): Hole {
  const found = BY_ID.get(id)
  if (!found) throw new Error(`没有这个孔 ${id}`)
  return found
}

export function holesIn(region: Region): Hole[] {
  return HOLES.filter((item) => item.region === region)
}

export function campOutline(region: Region): string | null {
  return OUTLINES.get(region) ?? null
}

export function neighbor(id: string, dir: readonly [number, number]): Hole | null {
  const current = BY_ID.get(id)
  if (!current) return null
  return BY_AXIAL.get(`${current.q + dir[0]},${current.r + dir[1]}`) ?? null
}

export function neighbors(id: string): Hole[] {
  return DIRS.flatMap((dir) => {
    const next = neighbor(id, dir)
    return next ? [next] : []
  })
}

export function isAdjacent(from: string, to: string): boolean {
  return neighbors(from).some((item) => item.id === to)
}

export function isNeutral(region: Region): boolean {
  return region !== 'center' && region !== 'north' && region !== 'south'
}

export function directionBetween(from: string, to: string): readonly [number, number] | null {
  const start = BY_ID.get(from)
  const end = BY_ID.get(to)
  if (!start || !end) return null
  let dq = end.q - start.q
  let dr = end.r - start.r
  const divisor = gcd(Math.abs(dq), Math.abs(dr))
  if (divisor === 0) return null
  dq /= divisor
  dr /= divisor
  return DIR_NAME[`${dq},${dr}`] ? [dq, dr] : null
}

export function arrowTarget(id: string, key: string): string | null {
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key]
  if (!arrow) return null
  const from = BY_ID.get(id)
  if (!from) return null
  let best: { id: string, score: number } | null = null
  for (const next of neighbors(id)) {
    const score = (next.x - from.x) * arrow[0] + (next.y - from.y) * arrow[1]
    if (score > 0 && (!best || score > best.score)) best = { id: next.id, score }
  }
  return best?.id ?? null
}

const VERTICAL_DIRS = {
  ArrowUp: [[0, -1], [1, -1]],
  ArrowDown: [[-1, 1], [0, 1]],
} as const

export function verticalNeighbor(id: string, key: 'ArrowUp' | 'ArrowDown', preferRight: boolean): string | null {
  const [left, right] = VERTICAL_DIRS[key]
  const order = preferRight ? [right, left] : [left, right]
  for (const dir of order) {
    const next = neighbor(id, dir)
    if (next) return next.id
  }
  return null
}

export function directionName(from: string, to: string): string | null {
  const dir = directionBetween(from, to)
  return dir ? DIR_NAME[`${dir[0]},${dir[1]}`] : null
}

function gcd(left: number, right: number): number {
  return right === 0 ? left : gcd(right, left % right)
}
