import { describe, expect, it } from 'vitest'
import { chooseXiangqiMove, searchXiangqiMove } from '@/xiangqi/ai/engine'
import { sameMove } from '@/xiangqi/board'
import type { XiangqiAiLevel } from '@/xiangqi/match'
import { applyMove, createGame, createPosition, legalMoves } from '@/xiangqi/rules'
import type { Move, Placement, XiangqiState } from '@/xiangqi/types'

const levels: XiangqiAiLevel[] = ['beginner', 'intermediate', 'advanced']
const options = { now: () => 0, maxNodes: 20_000, seed: 3 }

function piece(file: number, rank: number, side: Placement['side'], kind: Placement['kind']): Placement {
  return { file, rank, side, kind }
}

function move(fromFile: number, fromRank: number, toFile: number, toRank: number): Move {
  return { from: { file: fromFile, rank: fromRank }, to: { file: toFile, rank: toRank } }
}

function play(state: XiangqiState, candidate: Move | null): XiangqiState {
  const applied = applyMove(state, candidate)
  if (!applied.ok) throw new Error(applied.reason)
  return applied.state
}

function mateInTwo(): XiangqiState {
  return createPosition([
    piece(4, 8, 'red', 'general'), piece(2, 0, 'red', 'chariot'), piece(4, 4, 'red', 'horse'),
    piece(5, 1, 'red', 'horse'), piece(3, 1, 'black', 'general'), piece(4, 1, 'black', 'advisor'),
  ], 'red')
}

describe('象棋三档引擎', () => {
  it.each(levels)('%s 会当着取胜，且从终局不再选着', (level) => {
    const start = createPosition([
      piece(3, 9, 'red', 'general'), piece(8, 1, 'red', 'chariot'),
      piece(2, 2, 'red', 'horse'), piece(6, 2, 'red', 'horse'), piece(4, 0, 'black', 'general'),
    ], 'red')
    const end = play(start, chooseXiangqiMove(start, level, options))
    expect(end.winner).toBe('red')
    expect(['checkmate', 'stalemate']).toContain(end.reason)
    expect(chooseXiangqiMove(end, level, options)).toBeNull()
  })

  it('中高级预判黑车回吃，初级会取眼前的炮', () => {
    const bait = move(0, 6, 0, 4)
    const start = createPosition([
      piece(3, 9, 'red', 'general'), piece(0, 6, 'red', 'chariot'), piece(5, 0, 'black', 'general'),
      piece(0, 0, 'black', 'chariot'), piece(0, 4, 'black', 'cannon'),
    ], 'red')
    expect(legalMoves(play(start, bait)).some((reply) => sameMove(reply, move(0, 0, 0, 4)))).toBe(true)
    expect(chooseXiangqiMove(start, 'beginner', options)).toEqual(bait)
    expect(chooseXiangqiMove(start, 'intermediate', options)).not.toEqual(bait)
    expect(chooseXiangqiMove(start, 'advanced', options)).not.toEqual(bait)
  })

  it('高级能选择覆盖黑方全部合法应着的两着胜法', () => {
    const start = mateInTwo()
    expect(legalMoves(start).every((candidate) => play(start, candidate).winner !== 'red')).toBe(true)
    const next = play(start, chooseXiangqiMove(start, 'advanced', options))
    const replies = legalMoves(next)
    expect(replies.length).toBeGreaterThan(0)
    for (const reply of replies) {
      const after = play(next, reply)
      expect(legalMoves(after).some((candidate) => play(after, candidate).winner === 'red')).toBe(true)
    }
  })

  it.each(levels)('%s 用完整历史避免长将负，并处理唯一合法应将', (level) => {
    const placements = [piece(5, 9, 'red', 'general'), piece(8, 0, 'red', 'chariot'), piece(4, 0, 'black', 'general')]
    const cycle = [move(4, 0, 4, 1), move(8, 0, 8, 1), move(4, 1, 4, 0), move(8, 1, 8, 0)]
    let state = createPosition(placements, 'black')
    for (let ply = 0; ply < 7; ply += 1) state = play(state, cycle[ply % 4])
    expect(play(state, cycle[3]).reason).toBe('perpetual-check')
    expect(play(state, chooseXiangqiMove(state, level, options)).loser).not.toBe('red')

    const threatened = play(mateInTwo(), move(2, 0, 2, 1))
    expect(threatened.inCheck).toBe(true)
    const replies = legalMoves(threatened)
    expect(replies).toHaveLength(1)
    expect(chooseXiangqiMove(threatened, level, options)).toEqual(replies[0])
  })

  it('预算耗尽时仍返回一着合法棋', () => {
    const state = createGame()
    const result = searchXiangqiMove(state, 'advanced', { ...options, maxNodes: 0 })
    expect(result.depth).toBe(0)
    expect(result.nodes).toBe(0)
    expect(applyMove(state, result.move).ok).toBe(true)
  })
})
