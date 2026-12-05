import { describe, expect, it } from 'vitest'
import type { XiangqiMatchConfig } from '@/xiangqi/match'
import { createGame } from '@/xiangqi/rules'
import { matchLabel, matchMoveText, matchTurnText, resultReasonText, turnText } from '@/xiangqi/text'
import type { XiangqiState } from '@/xiangqi/types'

const config = { mode: 'ai', level: 'intermediate', human: 'black' } satisfies XiangqiMatchConfig

describe('象棋人机对局文案', () => {
  it('区分电脑先手与执黑玩家应将，保留课程的将军提示选项', () => {
    const first = createGame()
    const checked: XiangqiState = { ...first, turn: 'black', inCheck: true }
    expect(matchLabel(config)).toBe('人机对战 · 中级')
    expect(matchTurnText(first, config)).toBe('轮到电脑（红方）')
    expect(matchTurnText(checked, config)).toBe('轮到你（黑方）应将')
    expect(turnText(checked)).toBe('轮到黑方，黑方被将军')
    expect(turnText(checked, { mentionCheck: false })).toBe('轮到黑方')
  })

  it('长将结果按玩家视角显示胜负，并保留判负原因', () => {
    const end: XiangqiState = { ...createGame(), status: 'won', winner: 'black', loser: 'red', reason: 'perpetual-check' }
    expect(matchTurnText(end, config)).toBe('你赢了')
    expect(resultReasonText(end, config)).toBe('电脑（红方）长将')
    expect(matchTurnText(end, { mode: 'pvp' })).toBe('黑方胜，红方长将')
  })

  it('着法保留原谱并标出行棋方', () => {
    expect(matchMoveText('red', '炮二平五', config)).toBe('电脑（红方） 炮二平五')
    expect(matchMoveText('black', '马2进3', { mode: 'pvp' })).toBe('马2进3')
  })
})
