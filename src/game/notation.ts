import { isInside } from '@/game/board'
import type { Point } from '@/game/types'

const COLUMNS = 'ABCDEFGHIJKLMNO'

export function formatPoint(point: Point): string {
  return `${COLUMNS[point.x] ?? '?'}${point.y + 1}`
}

export function parsePoint(notation: string): Point | null {
  const matched = /^([A-Oa-o])(\d{1,2})$/.exec(notation.trim())
  if (!matched) return null
  const x = COLUMNS.indexOf(matched[1]!.toUpperCase())
  const y = Number(matched[2]) - 1
  const point = { x, y }
  return isInside(point) ? point : null
}
