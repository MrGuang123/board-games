import { describe, expect, it } from 'vitest'
import { clearSchedule } from '@/content/animation'
import { createInitialState } from '@/game/board'
import { DEMO_MOVES } from '@/content/demo'
import { placeStone } from '@/game/rules'

describe('清盘节奏', () => {
  it('单颗 300ms，棋子多时间隔变短，总时长不超过 900ms', () => {
    expect(clearSchedule(1, false)).toEqual({ gap: 8, duration: 300 })
    expect(clearSchedule(2, false).gap).toBe(8)
    const full = clearSchedule(225, false)
    expect(full.gap).toBeCloseTo(600 / 225)
    expect(full.duration).toBeLessThanOrEqual(900)
    expect(clearSchedule(10, true)).toEqual({ gap: 0, duration: 150 })
  })
})

describe('首页连五示例', () => {
  it('按交替落子，最后一手让黑棋横向连成五颗', () => {
    let state = createInitialState()
    for (const move of DEMO_MOVES) {
      expect(move.player).toBe(state.currentPlayer)
      const result = placeStone(state, move.point)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      state = result.state
    }
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines).toEqual([Array.from({ length: 5 }, (_, index) => ({ x: index + 5, y: 7 }))])
  })
})
