import { describe, expect, it } from 'vitest'
import { createGame, createPosition, legalMoves } from '@/checkers/rules'
import { emptySelection, pressHole } from '@/checkers/selection'
import type { Move } from '@/checkers/types'

describe('跳棋同点确认', () => {
  it('再点终点才提交，再点已选棋子会取消，换目标直接改预览', () => {
    const state = createGame()
    const grouped = new Map<string, Move[]>()
    for (const move of legalMoves(state)) {
      if (move.kind !== 'step') continue
      grouped.set(move.from, [...(grouped.get(move.from) ?? []), move])
    }
    const alternatives = [...grouped.values()].find((list) => list.length > 1)
    const first = alternatives?.[0]
    if (!first || first.kind !== 'step' || !alternatives) throw new Error('开局应有两步可走的棋子')
    const selected = pressHole(state, emptySelection, first.from, true)
    expect(selected.selection.from).toBe(first.from)
    expect(pressHole(state, selected.selection, first.from, true).selection.from).toBeNull()

    const preview = pressHole(state, selected.selection, first.to, true)
    expect(preview.move).toBeNull()
    expect(preview.selection.path).toEqual([first.to])
    expect(pressHole(state, preview.selection, first.to, true).move).toEqual(first)
    expect(pressHole(state, selected.selection, first.to, false).move).toEqual(first)

    const other = alternatives.find((move) => move.kind === 'step' && move.to !== first.to)
    if (!other || other.kind !== 'step') throw new Error('应有另一个相邻空孔')
    const switched = pressHole(state, preview.selection, other.to, true)
    expect(switched.move).toBeNull()
    expect(switched.selection.path).toEqual([other.to])
  })

  it('还不能结束的连跳再点当前落点时只提示，不报错', () => {
    const through = createPosition([
      { hole: 'q-2r-2', side: 'coral' },
      { hole: 'q-3r-2', side: 'jade' },
      { hole: 'q-4r-1', side: 'jade' },
    ], 'coral', { resolve: false })
    const selected = pressHole(through, emptySelection, 'q-2r-2', true).selection
    const midway = pressHole(through, selected, 'q-4r-2', true)
    expect(midway.move).toBeNull()
    expect(midway.selection.message).toBe('还要再跳一步。')
    const again = pressHole(through, midway.selection, 'q-4r-2', true)
    expect(again.move).toBeNull()
    expect(again.selection.message).toBe('还要再跳一步。')
    expect(again.selection.path).toEqual(['q-4r-2'])
  })
})
