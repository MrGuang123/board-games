import { describe, expect, it } from 'vitest'
import { chooseCheckersHint } from '@/checkers/ai/hint'
import { hole, holesIn, isNeutral } from '@/checkers/board'
import { applyMove, createGame, createPosition, legalMoves, moveEnd, targetCount } from '@/checkers/rules'
import type { CheckersState, Move, PieceSetup } from '@/checkers/types'

function play(state: CheckersState, move: Move | null | undefined) {
  const applied = applyMove(state, move)
  if (!applied.ok) throw new Error('提示必须是整手合法走法')
  return applied.state
}

describe('跳棋三层提示', () => {
  it('九颗棋已进营时优先提示当手获胜', () => {
    const pieces: PieceSetup[] = holesIn('north').filter(({ id }) => id !== 'q1r-5')
      .map(({ id }) => ({ hole: id, side: 'coral' }))
    pieces.push({ hole: 'q1r-4', side: 'coral' })
    const state = createPosition(pieces)
    const hint = chooseCheckersHint(state)
    expect(hint).toMatchObject({ move: { kind: 'step', from: 'q1r-4', to: 'q1r-5' }, kind: 'win' })
    expect(play(state, hint?.move)).toMatchObject({ status: 'won', winner: 'coral' })
  })

  it('进营提示说明实际增加的棋子并标出跳过的棋子', () => {
    const state = createPosition([
      { hole: 'q2r-3', side: 'coral' },
      { hole: 'q2r-4', side: 'jade' },
      { hole: 'q1r-4', side: 'coral' },
    ])
    const hint = chooseCheckersHint(state)
    expect(hint).toEqual({ move: { kind: 'jump', from: 'q2r-3', path: ['q2r-5'] }, kind: 'enterCamp', bridge: 'q2r-4' })
    expect(state.occupants[hint!.bridge!]).toBe('jade')
    expect(targetCount(play(state, hint?.move).occupants, state.turn)).toBe(1)
  })

  it('普通对局连跳保留各跳落孔，连续计算沿用相同结果', () => {
    const initial = createGame()
    const middle = play(initial, { kind: 'jump', from: 'q-4r6', path: ['q-2r4'] })
    const state = play(middle, { kind: 'jump', from: 'q2r-6', path: ['q2r-4'] })
    const snapshot = structuredClone(state)
    const hint = chooseCheckersHint(state)
    expect(hint).toEqual({ move: { kind: 'jump', from: 'q-4r8', path: ['q-4r6', 'q-4r4'] }, kind: 'jump', bridge: 'q-4r7' })
    expect(chooseCheckersHint(state)).toEqual(hint)
    expect(play(state, hint?.move).occupants['q-4r4']).toBe('coral')
    expect(state).toEqual(snapshot)
  })

  it('经过空闲营地时推荐可以提交的整条转向路线', () => {
    const state = createPosition([
      { hole: 'q-1r-2', side: 'coral' },
      { hole: 'q-1r-3', side: 'jade' },
      { hole: 'q0r-4', side: 'jade' },
    ])
    const hint = chooseCheckersHint(state)
    expect(hint).toEqual({ move: { kind: 'jump', from: 'q-1r-2', path: ['q-1r-4', 'q1r-4'] }, kind: 'jump', bridge: 'q-1r-3' })
    expect(isNeutral(hole('q-1r-4').region)).toBe(true)
    expect(applyMove(state, { kind: 'jump', from: 'q-1r-2', path: ['q-1r-4'] }).ok).toBe(false)
    expect(play(state, hint?.move).occupants['q1r-4']).toBe('coral')
  })

  it('搭桥只标正在盘上的棋子，并可用规则验证后续跳跃', () => {
    const state = createPosition([
      { hole: 'q2r3', side: 'coral' },
      { hole: 'q1r3', side: 'coral' },
      { hole: 'q4r1', side: 'jade' },
    ])
    const hint = chooseCheckersHint(state)
    expect(hint).toEqual({ move: { kind: 'step', from: 'q2r3', to: 'q2r2' }, kind: 'bridge', supported: 'q1r3' })
    expect(state.occupants[hint!.supported!]).toBe('coral')
    const followup = { kind: 'jump', from: 'q1r3', path: ['q3r1'] }
    expect(legalMoves(state)).not.toContainEqual(followup)
    const after = play(state, hint?.move)
    expect(after.turn).toBe('jade')
    expect(legalMoves(after, 'coral')).toContainEqual(followup)
  })

  it('跳板和进营之外的局面给出普通合法走法，使用停手后的执方', () => {
    const state = createPosition([{ hole: 'q0r0', side: 'jade' }], 'coral')
    expect(state).toMatchObject({ turn: 'jade', passed: 'coral' })
    const hint = chooseCheckersHint(state)
    expect(hint).toEqual({ move: { kind: 'step', from: 'q0r0', to: 'q-1r1' }, kind: 'suggestion' })
    expect(play(state, hint?.move).occupants[moveEnd(hint!.move)]).toBe('jade')
  })

  it('终局和等待规则停手的执方没有推荐', () => {
    const blocked = createPosition([{ hole: 'q0r0', side: 'jade' }], 'coral', { resolve: false })
    expect(chooseCheckersHint(blocked)).toBeNull()
    expect(chooseCheckersHint(createPosition([]))).toBeNull()
  })
})
