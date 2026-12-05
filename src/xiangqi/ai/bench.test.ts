import { describe, expect, it } from 'vitest'
import { createRandom, pickIndex } from '@/ai/random'
import { searchXiangqiMove } from '@/xiangqi/ai/engine'
import type { XiangqiAiLevel } from '@/xiangqi/match'
import { applyMove, createGame, legalMoves } from '@/xiangqi/rules'
import type { Move, Side, XiangqiState } from '@/xiangqi/types'

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
const enabled = env?.XIANGQI_AI_BENCH === '1'
const pairs = Number(env?.XIANGQI_AI_BENCH_PAIRS ?? 20)
const MAX_PLIES = 360
const comparisons = [['intermediate', 'beginner'], ['advanced', 'intermediate']] as const

type Sample = { duration: number, depth: number }

function play(state: XiangqiState, move: Move | null): XiangqiState {
  const result = applyMove(state, move)
  if (!result.ok) throw new Error('自对弈选中了非法着法')
  return result.state
}

function opening(index: number): XiangqiState {
  const random = createRandom((index + 1) * 997)
  let state = createGame()
  for (let ply = 0; ply < 2 + 2 * (index % 4) && state.status === 'playing'; ply += 1) {
    const moves = legalMoves(state)
    const quiet = moves.filter(({ to }) => state.board[to.rank][to.file] === null)
    const candidates = quiet.length ? quiet : moves
    state = play(state, candidates[pickIndex(candidates.length, random)])
  }
  return state
}

function playGame(
  start: XiangqiState,
  higher: XiangqiAiLevel,
  lower: XiangqiAiLevel,
  higherSide: Side,
  openingIndex: number,
  samples: Record<string, Sample[]>,
): XiangqiState {
  let state = start
  for (let ply = 0; ply < MAX_PLIES && state.status === 'playing'; ply += 1) {
    const level = state.turn === higherSide ? higher : lower
    const began = performance.now()
    const result = searchXiangqiMove(state, level, { seed: (openingIndex + 1) * 1103 + ply * 17, now: () => 0 })
    samples[level].push({ depth: result.depth, duration: performance.now() - began })
    state = play(state, result.move)
  }
  return state
}

function report(level: XiangqiAiLevel, samples: Sample[]): string {
  const values = samples.map(({ duration }) => duration).sort((left, right) => left - right)
  const p95 = values[Math.ceil(values.length * 0.95) - 1]
  const meanDepth = samples.reduce((sum, { depth }) => sum + depth, 0) / samples.length
  return `${level} 第 95 百分位 ${p95.toFixed(1)} ms，平均完整深度 ${meanDepth.toFixed(2)}`
}

describe.skipIf(!enabled)('象棋相邻难度配对自对弈', () => {
  it.each(comparisons)('%s 对 %s 的得分率至少 60%', (higher, lower) => {
    const sides: Side[] = ['red', 'black']
    const samples: Record<string, Sample[]> = { [higher]: [], [lower]: [] }
    const reasons = new Map<string, number>()
    let finishedPairs = 0
    let wins = 0
    let draws = 0
    let unfinished = 0
    for (let index = 0; index < pairs * 2 && finishedPairs < pairs; index += 1) {
      const start = opening(index)
      if (start.status !== 'playing') continue
      const games = sides.map((side) => playGame(start, higher, lower, side, index, samples))
      const incomplete = games.filter(({ status }) => status === 'playing').length
      if (incomplete) {
        unfinished += incomplete
        continue
      }
      finishedPairs += 1
      games.forEach(({ status, winner, reason }, gameIndex) => {
        if (status === 'draw') draws += 1
        if (winner === sides[gameIndex]) wins += 1
        if (reason) reasons.set(reason, (reasons.get(reason) ?? 0) + 1)
      })
    }
    const gamesPlayed = 2 * finishedPairs
    const rate = (wins + draws * 0.5) / gamesPlayed
    console.info(`${higher} 对 ${lower}，${wins} 胜 ${draws} 和 ${gamesPlayed - wins - draws} 负，得分率 ${(rate * 100).toFixed(1)}%，${unfinished} 局超步数，终局 ${JSON.stringify(Object.fromEntries(reasons))}`)
    if (gamesPlayed) console.info(report(higher, samples[higher]), report(lower, samples[lower]))
    expect(finishedPairs).toBe(pairs)
    expect(rate).toBeGreaterThanOrEqual(0.6)
  }, 15 * 60 * 1000)
})
