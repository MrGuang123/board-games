import { BOARD_SIZE, CELL_SIZE, HIT_RADIUS, STONE_HEIGHT } from '@/content/board'
import { isInside } from '@/game/board'
import type { Point } from '@/game/types'

const CENTER = (BOARD_SIZE - 1) / 2

export function pointToWorld(point: Point): { x: number; y: number; z: number } {
  return {
    x: (point.x - CENTER) * CELL_SIZE,
    y: STONE_HEIGHT / 2,
    z: (CENTER - point.y) * CELL_SIZE,
  }
}

export function worldToPoint(worldX: number, worldZ: number): Point | null {
  const rawX = worldX / CELL_SIZE + CENTER
  const rawY = CENTER - worldZ / CELL_SIZE
  const x = nearestIndex(rawX)
  const y = nearestIndex(rawY)
  if (x === null || y === null) return null
  const point = { x, y }
  return isInside(point) ? point : null
}

function nearestIndex(raw: number): number | null {
  const rounded = Math.round(raw)
  const max = BOARD_SIZE - 1
  if (rounded >= 0 && rounded <= max && Math.abs(raw - rounded) <= HIT_RADIUS + 1e-6) {
    return rounded === 0 ? 0 : rounded
  }
  if (Math.abs(raw - 0) <= HIT_RADIUS + 1e-6) return 0
  if (Math.abs(raw - max) <= HIT_RADIUS + 1e-6) return max
  return null
}
