import { describe, expect, it } from 'vitest'
import { chooseXiangqiHint } from '@/xiangqi/ai/hint'
import { sameSquare } from '@/xiangqi/board'
import { applyMove, createGame, createPosition, inCheck, legalMoves, QUIET_LIMIT } from '@/xiangqi/rules'
import type { Move, Placement, XiangqiState } from '@/xiangqi/types'

function piece(file: number, rank: number, side: Placement['side'], kind: Placement['kind']): Placement {
  return { file, rank, side, kind }
}

function move(fromFile: number, fromRank: number, toFile: number, toRank: number): Move {
  return { from: { file: fromFile, rank: fromRank }, to: { file: toFile, rank: toRank } }
}

function play(state: XiangqiState, candidate: Move): XiangqiState {
  const result = applyMove(state, candidate)
  if (!result.ok) throw new Error(result.reason)
  return result.state
}

function getHint(state: XiangqiState) {
  const hint = chooseXiangqiHint(state)
  if (!hint) throw new Error('预期这一回合有推荐着法')
  return hint
}

function beforeRepetition(state: XiangqiState, cycle: Move[]): XiangqiState {
  return [...cycle, ...cycle.slice(0, -1)].reduce(play, state)
}

describe('象棋人机提示', () => {
  it('被将时优先推荐合法的当着将死，并保留可核对的吃子信息', () => {
    const state = createPosition([
      piece(4, 9, 'red', 'general'), piece(8, 2, 'red', 'chariot'), piece(2, 2, 'red', 'horse'),
      piece(7, 1, 'red', 'horse'), piece(4, 0, 'black', 'general'), piece(4, 2, 'black', 'chariot'),
    ], 'red')
    expect(state.inCheck).toBe(true)

    const hint = getHint(state)
    expect(hint).toMatchObject({
      move: move(8, 2, 4, 2), kind: 'win', reason: 'checkmate', inCheck: true,
      capture: { side: 'black', kind: 'chariot' },
      related: [{ file: 8, rank: 2 }, { file: 4, rank: 9 }],
    })
    const won = play(state, hint.move)
    expect(won.winner).toBe('red')
    expect(chooseXiangqiHint(won)).toBeNull()
  })

  it('识别当着困毙，且将死与困毙优先于第 100 着限着', () => {
    const position = createPosition([
      piece(3, 9, 'red', 'general'), piece(8, 1, 'red', 'chariot'), piece(2, 2, 'red', 'horse'),
      piece(6, 2, 'red', 'horse'), piece(4, 0, 'black', 'general'),
    ], 'red')
    const state = { ...position, quiet: QUIET_LIMIT - 1 }
    const hint = getHint(state)
    expect(hint).toMatchObject({ kind: 'win', reason: 'stalemate' })
    expect(play(state, hint.move)).toMatchObject({ winner: 'red', reason: 'stalemate', inCheck: false })
  })

  it('只有一种应将和多种炮架处理时都给出合法解围', () => {
    const only = createPosition([
      piece(4, 8, 'red', 'general'), piece(2, 1, 'red', 'chariot'), piece(4, 4, 'red', 'horse'),
      piece(5, 1, 'red', 'horse'), piece(3, 1, 'black', 'general'), piece(4, 1, 'black', 'advisor'),
    ], 'black')
    const screened = createPosition([
      piece(5, 9, 'red', 'general'), piece(4, 6, 'red', 'cannon'), piece(4, 0, 'black', 'general'),
      piece(4, 3, 'black', 'chariot'), piece(0, 4, 'black', 'cannon'),
    ], 'black')
    expect(legalMoves(only)).toHaveLength(1)
    expect(legalMoves(screened).length).toBeGreaterThan(1)

    for (const state of [only, screened]) {
      const hint = getHint(state)
      expect(hint).toMatchObject({ kind: 'defend', inCheck: true })
      expect(legalMoves(state)).toContainEqual(hint.move)
      expect(inCheck(play(state, hint.move).board, state.turn)).toBe(false)
      expect(hint.related).toContainEqual(hint.move.from)
      expect(hint.related.every((square) => !sameSquare(square, hint.move.to) && state.board[square.rank][square.file])).toBe(true)
    }
  })

  it('用真实循环区别己方长将负与对方长将负', () => {
    const red = piece(5, 9, 'red', 'general')
    const black = piece(4, 0, 'black', 'general')
    const check = move(8, 1, 8, 0)
    const away = move(4, 0, 4, 1)
    const nextCheck = move(8, 0, 8, 1)
    const back = move(4, 1, 4, 0)
    const redToPlay = beforeRepetition(createPosition([red, black, piece(8, 0, 'red', 'chariot')], 'black'), [away, nextCheck, back, check])
    expect(play(redToPlay, check)).toMatchObject({ loser: 'red', reason: 'perpetual-check' })
    expect(play(redToPlay, getHint(redToPlay).move).loser).not.toBe('red')

    const blackToPlay = beforeRepetition(createPosition([red, black, piece(8, 1, 'red', 'chariot')], 'red'), [check, away, nextCheck, back])
    expect(getHint(blackToPlay)).toMatchObject({ move: back, kind: 'win', reason: 'perpetual-check', inCheck: true })
  })

  it('区分推荐着法实际触发的重复判和与无吃子限着', () => {
    const position = createPosition([piece(3, 9, 'red', 'general'), piece(4, 0, 'black', 'general')], 'red')
    const cycle = [move(3, 9, 3, 8), move(4, 0, 5, 0), move(3, 8, 3, 9), move(5, 0, 4, 0)]
    const repeating = { ...beforeRepetition(position, cycle), quiet: QUIET_LIMIT - 1 }
    expect(play(repeating, cycle[3])).toMatchObject({ status: 'draw', reason: 'repetition' })
    const drawn = getHint(repeating)
    expect(drawn).toMatchObject({ kind: 'draw', reason: play(repeating, drawn.move).reason })
    expect(getHint({ ...position, quiet: QUIET_LIMIT - 1 })).toMatchObject({ kind: 'draw', reason: 'no-capture' })
  })

  it('普通着法保留落子权，建议吃子时只记录实际目标棋子', () => {
    const opening = createGame()
    const snapshot = structuredClone(opening)
    const hint = getHint(opening)
    expect(opening).toEqual(snapshot)
    expect(legalMoves(opening)).toContainEqual(hint.move)

    const state = createPosition([
      piece(5, 9, 'red', 'general'), piece(0, 9, 'red', 'chariot'),
      piece(3, 0, 'black', 'general'), piece(0, 4, 'black', 'soldier'),
    ], 'red')
    const nearLimit = { ...state, quiet: QUIET_LIMIT - 1 }
    const capture = getHint(nearLimit)
    expect(capture).toMatchObject({ kind: 'capture', capture: { side: 'black', kind: 'soldier' } })
    expect(capture.related).toEqual([capture.move.from])
    expect(play(nearLimit, capture.move)).toMatchObject({ quiet: 0, reason: null })
  })
})
