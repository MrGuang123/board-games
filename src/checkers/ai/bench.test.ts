import { describe, expect, it } from 'vitest'
import { createRandom, pickIndex } from '@/ai/random'
import { searchCheckersMove } from '@/checkers/ai/engine'
import type { CheckersAiLevel } from '@/checkers/match'
import { applyMove, createGame, iterateDistinctMoves } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
const enabled = env?.CHECKERS_AI_BENCH === '1'
const pairs = Number(env?.CHECKERS_AI_BENCH_PAIRS ?? 20)
const MAX_PLAYS = 320
const levelPairs = [
  ['intermediate', 'beginner'],
  ['advanced', 'intermediate'],
] as const

function play(state: CheckersState, move: Move | null): CheckersState {
  const result = applyMove(state, move)
  if (!result.ok) throw new Error('自对弈选中了非法着法')
  return result.state
}

function opening(index: number): CheckersState {
  const random = createRandom((index + 1) * 997)
  let state = createGame(index % 2 === 0 ? 'coral' : 'jade')
  for (let turn = 0; turn < 4 + index % 9; turn += 1) {
    const moves = [...iterateDistinctMoves(state)].filter((move) => move !== null)
    state = play(state, moves[pickIndex(moves.length, random)])
  }
  return state
}

type Metric = { time: number, depth: number }

function game(
  start: CheckersState,
  higher: CheckersAiLevel,
  lower: CheckersAiLevel,
  higherSide: Side,
  openingIndex: number,
  metrics: Map<CheckersAiLevel, Metric[]>,
): CheckersState {
  let state = start
  for (let turn = 0; turn < MAX_PLAYS && state.status === 'playing'; turn += 1) {
    const level = state.turn === higherSide ? higher : lower
    const began = performance.now()
    const result = searchCheckersMove(state, level, { seed: (openingIndex + 1) * 1103 + turn * 17, now: () => 0 })
    metrics.get(level)?.push({ time: performance.now() - began, depth: result.depth })
    state = play(state, result.move)
  }
  return state
}

function report(level: CheckersAiLevel, metrics: Metric[]): string {
  const times = metrics.map(({ time }) => time).sort((left, right) => left - right)
  const meanDepth = metrics.reduce((total, item) => total + item.depth, 0) / metrics.length
  const percentile95 = times[Math.ceil(times.length * 0.95) - 1]
  return `${level} 第 95 百分位 ${percentile95.toFixed(1)} ms，平均完整深度 ${meanDepth.toFixed(2)}`
}

describe.skipIf(!enabled)('跳棋相邻难度配对自对弈', () => {
  it.each(levelPairs)('%s 对 %s 的得分率至少 60%', (higher, lower) => {
    const sides: Side[] = ['coral', 'jade']
    const metrics = new Map<CheckersAiLevel, Metric[]>([[higher, []], [lower, []]])
    const reasons = new Map<string, number>()
    let finishedPairs = 0
    let unfinished = 0
    let wins = 0
    let draws = 0
    for (let index = 0; index < pairs * 2 && finishedPairs < pairs; index += 1) {
      const start = opening(index)
      const games = sides.map((side) => game(start, higher, lower, side, index, metrics))
      const incomplete = games.filter(({ status }) => status === 'playing').length
      if (incomplete) {
        unfinished += incomplete
        continue
      }
      finishedPairs += 1
      games.forEach((state, gameIndex) => {
        if (state.status === 'draw') draws += 1
        if (state.winner === sides[gameIndex]) wins += 1
        if (state.reason) reasons.set(state.reason, (reasons.get(state.reason) ?? 0) + 1)
      })
    }
    const matched = finishedPairs * 2
    const rate = (wins + draws * 0.5) / matched
    const result = `${higher} 对 ${lower}，${wins} 胜 ${draws} 和 ${matched - wins - draws} 负，得分率 ${(rate * 100).toFixed(1)}%，${unfinished} 局超步数，终局 ${JSON.stringify(Object.fromEntries(reasons))}`
    console.info(result, report(higher, metrics.get(higher)!), report(lower, metrics.get(lower)!))
    expect(finishedPairs).toBe(pairs)
    expect(rate).toBeGreaterThanOrEqual(0.6)
  }, 60 * 60 * 1_000)
})
