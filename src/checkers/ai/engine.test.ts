import { describe, expect, it } from 'vitest'
import { chooseCheckersMove, searchCheckersMove } from '@/checkers/ai/engine'
import { holesIn } from '@/checkers/board'
import type { CheckersAiLevel } from '@/checkers/match'
import { applyMove, createGame, createPosition, iterateDistinctMoves, legalMoves, moveEnd } from '@/checkers/rules'
import type { CheckersState, Move, PieceSetup } from '@/checkers/types'

const levels: CheckersAiLevel[] = ['beginner', 'intermediate', 'advanced']
const fixed = { now: () => 0, seed: 17 }

describe('跳棋人机', () => {
  it.each(levels)('%s 会发现最后一手进营并获胜', (level) => {
    const missing = 'q1r-5'
    const pieces: PieceSetup[] = holesIn('north').filter(({ id }) => id !== missing)
      .map(({ id }) => ({ hole: id, side: 'coral' }))
    pieces.push({ hole: 'q1r-4', side: 'coral' })
    const state = createPosition(pieces)
    const move = chooseCheckersMove(state, level, fixed)
    const result = applyMove(state, move)
    expect(result).toMatchObject({ ok: true, state: { status: 'won', winner: 'coral', reason: 'camp' } })
  })

  it('中级和高级会堵住对方下一手即可占领的最后一个营位', () => {
    const missing = 'q-1r5'
    const pieces: PieceSetup[] = holesIn('south').filter(({ id }) => id !== missing)
      .map(({ id }) => ({ hole: id, side: 'jade' }))
    pieces.push({ hole: 'q-1r4', side: 'jade' }, { hole: 'q0r4', side: 'coral' }, { hole: 'q0r0', side: 'coral' })
    const state = createPosition(pieces)
    const block = { kind: 'step', from: 'q0r4', to: missing }
    expect(chooseCheckersMove(state, 'beginner', fixed)).not.toEqual(block)
    expect(chooseCheckersMove(state, 'intermediate', fixed)).toEqual(block)
    expect(chooseCheckersMove(state, 'advanced', fixed)).toEqual(block)
  })

  it('高级能腾出最后一颗棋的跳跃入口，确保下一次轮到己方时获胜', () => {
    const pieces: PieceSetup[] = holesIn('north').filter(({ id }) => id !== 'q4r-8')
      .map(({ id }) => ({ hole: id, side: 'coral' }))
    pieces.push({ hole: 'q4r-4', side: 'coral' }, { hole: 'q0r2', side: 'jade' })
    const state = createPosition(pieces)
    expect(canWinThisTurn(state)).toBe(false)

    const intermediate = applyMove(state, chooseCheckersMove(state, 'intermediate', fixed))
    const advanced = applyMove(state, chooseCheckersMove(state, 'advanced', fixed))
    if (!intermediate.ok || !advanced.ok) throw new Error('电脑走法无效')
    expect(winsAfterEveryReply(intermediate.state)).toBe(false)
    expect(winsAfterEveryReply(advanced.state)).toBe(true)
  })

  it('搜索按自动停手后的实际行动方继续展开', () => {
    const state = createPosition([{ hole: 'q0r0', side: 'coral' }])
    const choice = searchCheckersMove(state, 'advanced', fixed)
    expect(choice.depth).toBe(4)
    expect(applyMove(state, choice.move)).toMatchObject({ ok: true, state: { turn: 'coral', passed: 'jade' } })
  })

  it('节点或时间用尽时保留合法着法，终局不再选着', () => {
    const state = createGame('jade')
    const result = searchCheckersMove(state, 'advanced', { ...fixed, maxNodes: 1 })
    expect(result).toMatchObject({ depth: 0, nodes: 1 })
    expect(applyMove(state, result.move).ok).toBe(true)
    const timedOut = searchCheckersMove(state, 'advanced', { ...fixed, timeMs: 0 })
    expect(timedOut).toMatchObject({ depth: 0, nodes: 0 })
    expect(applyMove(state, timedOut.move).ok).toBe(true)
    expect(chooseCheckersMove(createPosition([]), 'beginner', fixed)).toBeNull()
  })

  it('同终点保留最短合法路线，且与全部合法着法的终点一致', () => {
    const state = createPosition([
      { hole: 'q0r0', side: 'coral' },
      { hole: 'q1r0', side: 'jade' },
      { hole: 'q0r1', side: 'coral' },
      { hole: 'q1r1', side: 'jade' },
    ])
    const destinations = (moves: Move[]) => new Set(moves.map((move) => `${move.from}:${moveEnd(move)}`))
    const all = legalMoves(state)
    const distinct = [...iterateDistinctMoves(state)].filter((move) => move !== null)
    expect(destinations(distinct)).toEqual(destinations(all))
    expect(destinations(distinct).size).toBe(distinct.length)
    expect(all).toContainEqual({ kind: 'jump', from: 'q0r0', path: ['q2r0', 'q0r2'] })
    expect(distinct).toContainEqual({ kind: 'jump', from: 'q0r0', path: ['q0r2'] })
    expect(distinct.every((move) => applyMove(state, move).ok)).toBe(true)
  })

  it('规则拒绝不完整的电脑着法，也会清理多余字段', () => {
    const state = createGame()
    const move = legalMoves(state)[0]
    expect(applyMove(state, null)).toEqual({ ok: false, reason: 'illegal' })
    expect(applyMove(state, { kind: 'jump', from: move.from })).toEqual({ ok: false, reason: 'illegal' })
    const result = applyMove(state, { ...move, extra: 'ignored' })
    expect(result.ok && result.state.lastMove).toEqual(move)
  })
})

function canWinThisTurn(state: CheckersState): boolean {
  return legalMoves(state).some((move) => {
    const next = applyMove(state, move)
    return next.ok && next.state.winner === 'coral'
  })
}

function winsAfterEveryReply(state: CheckersState): boolean {
  const replies = legalMoves(state)
  return state.turn === 'jade' && replies.length > 0 && replies.every((move) => {
    const next = applyMove(state, move)
    return next.ok && canWinThisTurn(next.state)
  })
}
