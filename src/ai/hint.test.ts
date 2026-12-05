import { describe, expect, it } from 'vitest'
import { chooseGomokuHint } from '@/ai/hint'
import { createInitialState, getCell, toIndex } from '@/game/board'
import { formatPoint, parsePoint } from '@/game/notation'
import { placeStone } from '@/game/rules'
import type { GameState, Player } from '@/game/types'

function position(black: string[], white: string[], currentPlayer: Player = 'black'): GameState {
  const state = createInitialState()
  for (const [stones, player] of [[black, 'black'], [white, 'white']] as const) {
    for (const notation of stones) {
      const point = parsePoint(notation)
      if (!point) throw new Error(notation)
      state.board[toIndex(point)] = player
      state.moves.push({ point, player })
    }
  }
  return { ...state, currentPlayer }
}

function hintFor(state: GameState) {
  const hint = chooseGomokuHint(state)
  if (!hint) throw new Error('预期有可推荐的落点')
  expect(placeStone(state, hint.point).ok).toBe(true)
  expect(hint.related.every((point) => getCell(state.board, point) !== null)).toBe(true)
  return hint
}

describe('五子棋对局提示', () => {
  it.each([
    { stones: ['D5', 'E5', 'F5', 'G5'], wall: 'C5', goal: 'H5' },
    { stones: ['E3', 'E4', 'E5', 'E6'], wall: 'E2', goal: 'E7' },
    { stones: ['D4', 'E5', 'F6', 'G7'], wall: 'C3', goal: 'H8' },
    { stones: ['D9', 'E8', 'F7', 'G6'], wall: 'C10', goal: 'H5' },
    { stones: ['F8', 'G8', 'I8', 'J8', 'K8'], wall: 'A1', goal: 'H8' },
  ])('三层提示指向成五点 $goal，棋线只标已落的棋子', ({ stones, wall, goal }) => {
    const hint = hintFor(position(stones, [wall]))
    expect(hint.kind).toBe('win')
    expect(formatPoint(hint.point)).toBe(goal)
    expect(hint.related.map(formatPoint)).toEqual(stones)
  })

  it('玩家执白且双方都有成五点时，优先提示白方取胜', () => {
    const hint = hintFor(position(['A1', 'B1', 'C1', 'D1'], ['A15', 'B15', 'C15', 'D15'], 'white'))
    expect(hint.kind).toBe('win')
    expect(formatPoint(hint.point)).toBe('E15')
    expect(hint.related.map(formatPoint)).toEqual(['A15', 'B15', 'C15', 'D15'])
  })

  it('两条敌方棋线共用一个成五点时，仍只有一个挡点', () => {
    const horizontal = ['D8', 'E8', 'F8', 'G8']
    const vertical = ['H4', 'H5', 'H6', 'H7']
    const hint = hintFor(position(['C8', 'H3'], [...horizontal, ...vertical]))
    expect(hint).toMatchObject({ kind: 'block', threatCount: 1 })
    expect(formatPoint(hint.point)).toBe('H8')
    expect(hint.related.map(formatPoint)).toEqual([...horizontal, ...vertical])
  })

  it('对手有两个成五点时，给其中一个挡点并说明还有成五点', () => {
    const state = position([], ['G8', 'H8', 'I8', 'J8'])
    const hint = hintFor(state)
    expect(hint).toMatchObject({ kind: 'multipleThreats', threatCount: 2 })
    expect(['F8', 'K8']).toContain(formatPoint(hint.point))
    expect(hint.related.map(formatPoint)).toEqual(['G8', 'H8', 'I8', 'J8'])

    const blocked = placeStone(state, hint.point)
    if (!blocked.ok) throw new Error('预期挡点可下')
    const next = hintFor(blocked.state)
    expect(next.kind).toBe('win')
    expect(next.point).not.toEqual(hint.point)
  })

  it.each([
    { name: '直活三', stones: ['H8', 'I8'], walls: ['E8', 'L8'], options: ['G8', 'J8'] },
    { name: '跳活三', stones: ['G8', 'J8'], walls: [], options: ['H8', 'I8'] },
  ])('$name 只标能支撑推荐的同方向棋子', ({ stones, walls, options }) => {
    const hint = hintFor(position(stones, walls))
    expect(hint.kind).toBe('openThree')
    expect(options).toContain(formatPoint(hint.point))
    expect(hint.related.map(formatPoint)).toEqual(stones)
  })

  it.each([
    { name: '棋盘边界', stones: ['A1', 'B1'], walls: [] },
    { name: '两端受堵', stones: ['H8', 'I8'], walls: ['F8', 'K8'] },
  ])('$name 仍给一般推荐，不误报活三', ({ stones, walls }) => {
    expect(hintFor(position(stones, walls))).toMatchObject({ kind: 'suggestion', related: [] })
  })

  it('空盘推荐天元，相同输入的提示稳定且不修改局面', () => {
    const state = createInitialState()
    const original = structuredClone(state)
    const first = hintFor(state)
    expect(first).toMatchObject({ point: { x: 7, y: 7 }, kind: 'suggestion', related: [] })
    expect(chooseGomokuHint(state)).toEqual(first)
    expect(state).toEqual(original)
  })

  it('终局或棋盘没有空位时不给推荐', () => {
    const state = createInitialState()
    expect(chooseGomokuHint({ ...state, status: 'won' })).toBeNull()
    state.board.fill('black')
    expect(chooseGomokuHint(state)).toBeNull()
  })
})
