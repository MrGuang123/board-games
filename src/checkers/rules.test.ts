import { describe, expect, it } from 'vitest'
import { hole, HOLES, holesIn, isNeutral } from '@/checkers/board'
import { applyMove, createGame, createPosition, legalMoves, PIECE_COUNT, replayFrom, STALL_LIMIT, targetCount, undoToPreviousPlay } from '@/checkers/rules'
import { choices, previewMove, selectHole } from '@/checkers/selection'
import type { CheckersState, Move, PieceSetup, Side } from '@/checkers/types'

function piece(hole: string, side: Side): PieceSetup {
  return { hole, side }
}

function mustMove(state: CheckersState, move: Move): CheckersState {
  const applied = applyMove(state, move)
  expect(applied.ok).toBe(true)
  if (!applied.ok) throw new Error('unreachable')
  return applied.state
}

function step(from: string, to: string): Move {
  return { kind: 'step', from, to }
}

function jump(from: string, path: string[]): Move {
  return { kind: 'jump', from, path }
}

describe('跳棋规则', () => {
  it('开局是 121 孔、双方各 10 子且不重叠，下方珊瑚先走', () => {
    expect(HOLES).toHaveLength(121)
    expect(new Set(HOLES.map((item) => item.id)).size).toBe(121)
    for (const region of ['north', 'south', 'northeast', 'northwest', 'southeast', 'southwest'] as const) {
      expect(holesIn(region)).toHaveLength(10)
    }
    expect(holesIn('center')).toHaveLength(61)
    const state = createGame()
    const coral = Object.values(state.occupants).filter((side) => side === 'coral')
    const jade = Object.values(state.occupants).filter((side) => side === 'jade')
    expect(coral).toHaveLength(PIECE_COUNT)
    expect(jade).toHaveLength(PIECE_COUNT)
    expect(Object.keys(state.occupants)).toHaveLength(20)
    expect(holesIn('south').every((item) => state.occupants[item.id] === 'coral')).toBe(true)
    expect(holesIn('north').every((item) => state.occupants[item.id] === 'jade')).toBe(true)
    expect(state.turn).toBe('coral')
    expect(createGame('jade').turn).toBe('jade')
  })

  it('中央棋子可以沿六个方向各走一步', () => {
    const state = createPosition([piece('q0r0', 'coral')], 'coral', { resolve: false })
    const steps = legalMoves(state).filter((move) => move.kind === 'step')
    expect(steps.map((move) => move.kind === 'step' ? move.to : '')).toEqual([
      'q1r0', 'q1r-1', 'q0r-1', 'q-1r0', 'q-1r1', 'q0r1',
    ])
    const edge = applyMove(state, step('q0r0', 'q9r9'))
    expect(edge.ok).toBe(false)
  })

  it('可以跳过任意颜色，被跳过的棋子留在原孔', () => {
    const state = createPosition([
      piece('q0r0', 'coral'),
      piece('q1r0', 'jade'),
      piece('q0r1', 'coral'),
    ], 'coral', { resolve: false })
    expect(legalMoves(state).some((move) => move.kind === 'jump' && move.path[0] === 'q2r0')).toBe(true)
    expect(legalMoves(state).some((move) => move.kind === 'jump' && move.path[0] === 'q0r2')).toBe(true)
    const next = mustMove(state, jump('q0r0', ['q2r0']))
    expect(next.occupants.q1r0).toBe('jade')
    expect(next.occupants.q2r0).toBe('coral')
    expect(next.occupants.q0r0).toBeUndefined()
    expect(applyMove(state, jump('q0r0', ['q3r0'])).ok).toBe(false)
    expect(applyMove(state, step('q0r0', 'q1r0')).ok).toBe(false)
  })

  it('连跳可以换方向，不能把走和跳混在一手，也不能回到起点', () => {
    const state = createPosition([
      piece('q0r0', 'coral'),
      piece('q1r0', 'jade'),
      piece('q2r1', 'coral'),
    ], 'coral', { resolve: false })
    const chain = jump('q0r0', ['q2r0', 'q2r2'])
    expect(legalMoves(state).some((move) => move.kind === 'jump' && move.path.join() === 'q2r0,q2r2')).toBe(true)
    expect(applyMove(state, jump('q0r0', ['q2r0', 'q0r0'])).ok).toBe(false)
    expect(applyMove(state, jump('q0r0', ['q1r0'])).ok).toBe(false)
    const next = mustMove(state, chain)
    expect(next.occupants.q2r2).toBe('coral')
    expect(next.occupants.q1r0).toBe('jade')
    expect(next.turn).toBe('jade')
  })

  it('空闲营只能当连跳的中途落点，走不出去的预览不会出现', () => {
    const open = createPosition([
      piece('q-2r-2', 'coral'),
      piece('q-3r-2', 'jade'),
    ], 'coral', { resolve: false })
    expect(legalMoves(open).some((move) => move.kind === 'jump' && move.path[0] === 'q-4r-2')).toBe(false)
    expect(choices(open, { from: 'q-2r-2', path: [], message: null }).some((item) => item.to === 'q-4r-2')).toBe(false)

    const through = createPosition([
      piece('q-2r-2', 'coral'),
      piece('q-3r-2', 'jade'),
      piece('q-4r-1', 'jade'),
    ], 'coral', { resolve: false })
    const selected = selectHole(through, { from: null, path: [], message: null }, 'q-2r-2')
    const first = choices(through, selected).find((item) => item.to === 'q-4r-2')
    expect(first).toMatchObject({ kind: 'jump', finishes: false })
    const midway = selectHole(through, selected, 'q-4r-2')
    expect(midway.message).toBe('还要再跳一步。')
    expect(previewMove(through, midway)).toBeNull()
    const landed = selectHole(through, midway, 'q-4r0')
    expect(previewMove(through, landed)).toEqual(jump('q-2r-2', ['q-4r-2', 'q-4r0']))
    for (const move of legalMoves(through)) {
      const end = move.kind === 'step' ? move.to : move.path[move.path.length - 1]
      expect(isNeutral(hole(end).region)).toBe(false)
    }
  })

  it('进入目标营后不能再离开，对方棋子只占孔、不交换', () => {
    const chain = createPosition([
      piece('q2r-3', 'coral'),
      piece('q2r-4', 'jade'),
      piece('q1r-4', 'coral'),
    ], 'coral', { resolve: false })
    expect(legalMoves(chain).some((move) => move.kind === 'jump' && move.path.join() === 'q2r-5')).toBe(true)
    expect(legalMoves(chain).some((move) => move.kind === 'jump' && move.path.join() === 'q2r-5,q0r-3')).toBe(false)

    const inside = createPosition([piece('q2r-5', 'coral'), piece('q1r-4', 'jade')], 'coral', { resolve: false })
    expect(legalMoves(inside).some((move) => move.kind === 'step' && move.to === 'q3r-5')).toBe(true)
    expect(legalMoves(inside).some((move) => move.kind === 'step' && move.to === 'q2r-4')).toBe(false)
    expect(legalMoves(inside).some((move) => move.kind === 'jump')).toBe(false)

    const blocked = createPosition([
      piece('q1r-5', 'jade'),
      piece('q1r-4', 'coral'),
    ], 'jade', { resolve: false })
    const left = mustMove(blocked, step('q1r-5', 'q2r-5'))
    expect(left.occupants['q2r-5']).toBe('jade')
    const entered = mustMove(left, step('q1r-4', 'q1r-5'))
    expect(entered.occupants['q1r-5']).toBe('coral')
    expect(entered.occupants['q2r-5']).toBe('jade')
  })

  it('十颗棋子进入对面营地后立即获胜，终局不能再走', () => {
    const empty = 'q1r-5'
    const pieces = holesIn('north')
      .filter((item) => item.id !== empty)
      .map((item) => piece(item.id, 'coral'))
    pieces.push(piece('q1r-4', 'coral'))
    const state = createPosition(pieces, 'coral', { resolve: false })
    expect(targetCount(state.occupants, 'coral')).toBe(9)
    const won = mustMove(state, step('q1r-4', empty))
    expect(won.status).toBe('won')
    expect(won.winner).toBe('coral')
    expect(won.reason).toBe('camp')
    expect(applyMove(won, step(empty, 'q1r-4')).ok).toBe(false)
    expect(legalMoves(won)).toHaveLength(0)
  })

  it('无棋可走会自动停手，双方连续停手判和，悔棋会撤回停手', () => {
    const alone = createPosition([piece('q0r0', 'coral')])
    const move = legalMoves(alone).find((item) => item.kind === 'step')
    if (!move || move.kind !== 'step') throw new Error('缺少单步')
    const passed = mustMove(alone, move)
    expect(passed.events.at(-1)).toMatchObject({ type: 'pass', side: 'jade' })
    expect(passed.turn).toBe('coral')
    const start = createPosition([piece('q0r0', 'coral')], 'coral', { resolve: false })
    const undone = undoToPreviousPlay(start, passed)
    expect(undone.events).toEqual([])
    expect(undone.occupants.q0r0).toBe('coral')

    const draw = createPosition([])
    expect(draw.status).toBe('draw')
    expect(draw.reason).toBe('double-pass')
    expect(draw.events.map((event) => event.type)).toEqual(['pass', 'pass'])
  })

  it('同一局面和待走方第三次出现时判和', () => {
    let state = createPosition([
      piece('q0r0', 'coral'),
      piece('q0r2', 'jade'),
    ], 'coral', { resolve: false })
    const script = [
      step('q0r0', 'q1r0'),
      step('q0r2', 'q1r2'),
      step('q1r0', 'q0r0'),
      step('q1r2', 'q0r2'),
    ]
    for (let round = 0; round < 2; round += 1) {
      for (const move of script) state = mustMove(state, move)
    }
    expect(state.status).toBe('draw')
    expect(state.reason).toBe('repetition')
  })

  it('连续 100 手没有新棋子进入营地时判和', () => {
    const path = centerSnake().slice(0, 51)
    expect(path).toHaveLength(51)
    let state = createPosition([piece(path[0], 'coral')], 'coral', { resolve: false })
    for (let index = 0; index < 50; index += 1) {
      state = mustMove(state, step(path[index], path[index + 1]))
      expect(state.status).toBe(index === 49 ? 'draw' : 'playing')
    }
    expect(state.reason).toBe('stall')
    expect(state.stall).toBe(STALL_LIMIT)
    expect(applyMove(state, step(path[50], path[49])).ok).toBe(false)
  })

  it('标准局面可以悔掉最近一手，并按规则重放', () => {
    const start = createGame()
    const move = legalMoves(start).find((item) => item.kind === 'step')
    if (!move) throw new Error('开局没有单步')
    const played = mustMove(start, move)
    const undone = undoToPreviousPlay(createGame(), played)
    expect(undone.events).toEqual([])
    expect(undone.occupants).toEqual(start.occupants)
    expect(replayFrom(createGame(), played.events)?.occupants).toEqual(played.occupants)
  })
})

function centerSnake(): string[] {
  const rows = new Map<number, Array<{ id: string, q: number }>>()
  for (const item of holesIn('center')) {
    const row = rows.get(item.r) ?? []
    row.push(item)
    rows.set(item.r, row)
  }
  return [...rows.keys()].sort((left, right) => left - right).flatMap((r, index) => {
    const row = [...(rows.get(r) ?? [])]
    row.sort((left, right) => index % 2 === 0 ? left.q - right.q : right.q - left.q)
    return row.map((item) => item.id)
  })
}
