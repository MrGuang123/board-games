import { expect, it } from 'vitest'
import type { XiangqiHint } from '@/xiangqi/ai/hint'
import { createGame, createPosition } from '@/xiangqi/rules'
import { describeHint } from './hintText'

it('应将提示先给思路和相关棋子，第三层才给出完整的中文记谱', () => {
  const game = createPosition([
    { file: 4, rank: 9, side: 'red', kind: 'general' },
    { file: 5, rank: 0, side: 'black', kind: 'general' },
    { file: 4, rank: 1, side: 'black', kind: 'chariot' },
    { file: 3, rank: 5, side: 'red', kind: 'chariot' },
  ], 'red')
  const move = { from: { file: 3, rank: 5 }, to: { file: 4, rank: 5 } }
  const result: XiangqiHint = { move, inCheck: true, kind: 'defend', related: [move.from, { file: 4, rank: 9 }] }
  const first = describeHint(game, { level: 1, result })
  const second = describeHint(game, { level: 2, result })
  expect(first).toContain('帅被将军了')
  expect(second).toContain('标出的帅和红方的车')
  expect(first + second).not.toContain('车六平五')
  expect(describeHint(game, { level: 3, result })).toBe('推荐「车六平五」。这着能解除将军。')
})

it('终局说明区分将死、困毙、长将以及两类和棋', () => {
  const game = createGame()
  const move = { from: { file: 1, rank: 9 }, to: { file: 2, rank: 7 } }
  const report = (kind: XiangqiHint['kind'], reason: XiangqiHint['reason']) => describeHint(game, {
    level: 3, result: { move, kind, reason, inCheck: false, related: [move.from] },
  })
  expect(report('win', 'checkmate')).toContain('将死对方')
  expect(report('win', 'stalemate')).toContain('判困毙')
  expect(report('win', 'perpetual-check')).toContain('对方因长将判负')
  expect(report('loss', 'perpetual-check')).toContain('这着会因长将判负')
  expect(report('draw', 'repetition')).toContain('第三次出现')
  expect(report('draw', 'no-capture')).toContain('100 着没有吃子')
})

it('吃子理由只说明眼前能吃什么', () => {
  const game = createGame()
  const move = { from: { file: 1, rank: 7 }, to: { file: 1, rank: 0 } }
  const result: XiangqiHint = {
    move, kind: 'capture', capture: { side: 'black', kind: 'horse' }, inCheck: false, related: [move.from],
  }
  expect(describeHint(game, { level: 3, result })).toBe('推荐「炮八进七」。这着能吃掉黑方的马。')
})
