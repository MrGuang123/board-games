import { describe, expect, it } from 'vitest'
import { parsePoint } from '@/game/notation'
import {
  FIVE,
  OPEN_FOUR,
  OPEN_THREE,
  OPEN_TWO,
  RUSH_FOUR,
  SLEEP_THREE,
  SLEEP_TWO,
  lineShapes,
  scoreShapes,
} from '@/ai/patterns'

function shapes(self: string[], focus: string, opp: string[] = []) {
  const board = new Int8Array(225)
  for (const notation of self) {
    const point = parsePoint(notation)
    if (!point) throw new Error(notation)
    board[point.y * 15 + point.x] = 1
  }
  for (const notation of opp) {
    const point = parsePoint(notation)
    if (!point) throw new Error(notation)
    board[point.y * 15 + point.x] = 2
  }
  const point = parsePoint(focus)
  if (!point) throw new Error(focus)
  return lineShapes(board, point.x, point.y, 1)
}

describe('棋型识别', () => {
  it('连五：连续五子，贴边也算，四子不是', () => {
    expect(shapes(['D8', 'E8', 'F8', 'G8'], 'H8')).toContain(FIVE)
    expect(shapes(['A1', 'B1', 'C1', 'D1'], 'E1')).toContain(FIVE)
    expect(shapes(['D8', 'E8', 'F8'], 'G8')).not.toContain(FIVE)
  })

  it('活四：两端都能成五；被挡住或只有四子缺口时不是', () => {
    expect(shapes(['F8', 'G8', 'H8'], 'E8')).toContain(OPEN_FOUR)
    expect(shapes(['E8', 'F8', 'G8'], 'H8')).toContain(OPEN_FOUR)
    expect(shapes(['E8', 'F8', 'G8'], 'H8', ['D8'])).not.toContain(OPEN_FOUR)
  })

  it('冲四：只有一个成五点，包括跳四和贴边', () => {
    expect(shapes(['D8', 'E8', 'F8'], 'G8', ['C8'])).toContain(RUSH_FOUR)
    expect(shapes(['D8', 'E8', 'G8'], 'H8')).toContain(RUSH_FOUR)
    expect(shapes(['E8', 'G8', 'H8'], 'I8')).toContain(RUSH_FOUR)
    expect(shapes(['A1', 'B1', 'C1'], 'D1')).toContain(RUSH_FOUR)
    expect(shapes(['F8', 'G8', 'H8'], 'E8')).not.toContain(RUSH_FOUR)
  })

  it('活三：再一手能成活四', () => {
    expect(shapes(['H8', 'I8'], 'G8')).toContain(OPEN_THREE)
    expect(shapes(['G8', 'H8'], 'J8')).toContain(OPEN_THREE)
    expect(shapes(['H8', 'I8'], 'G8', ['F8'])).not.toContain(OPEN_THREE)
  })

  it('眠三：再一手只能成冲四', () => {
    expect(shapes(['E8', 'F8'], 'G8', ['D8'])).toContain(SLEEP_THREE)
    expect(shapes(['E8', 'F8'], 'H8', ['D8'])).toContain(SLEEP_THREE)
    expect(shapes(['D8', 'G8'], 'H8')).toContain(SLEEP_THREE)
    expect(shapes(['H8', 'I8'], 'G8')).not.toContain(SLEEP_THREE)
  })

  it('活二：再一手能成活三', () => {
    expect(shapes(['H8'], 'I8')).toContain(OPEN_TWO)
    expect(shapes(['G8'], 'I8')).toContain(OPEN_TWO)
    expect(shapes(['H8'], 'I8', ['G8'])).not.toContain(OPEN_TWO)
  })

  it('眠二：再一手只能成眠三', () => {
    expect(shapes(['E8'], 'F8', ['D8'])).toContain(SLEEP_TWO)
    expect(shapes(['A1'], 'B1')).toContain(SLEEP_TWO)
    expect(shapes(['H8'], 'I8')).not.toContain(SLEEP_TWO)
  })

  it('组合分：双冲四、冲四活三按活四，双活三为 5000', () => {
    expect(scoreShapes([FIVE, OPEN_THREE])).toBe(100_000)
    expect(scoreShapes([OPEN_FOUR])).toBe(10_000)
    expect(scoreShapes([RUSH_FOUR, RUSH_FOUR])).toBe(10_000)
    expect(scoreShapes([RUSH_FOUR, OPEN_THREE])).toBe(10_000)
    expect(scoreShapes([OPEN_THREE, OPEN_THREE])).toBe(5_000)
    expect(scoreShapes([RUSH_FOUR])).toBe(1_200)
    expect(scoreShapes([SLEEP_THREE, OPEN_TWO])).toBe(250)
  })
})
