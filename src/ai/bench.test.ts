import { describe, expect, it } from 'vitest'
import { chooseMove } from '@/ai'
import type { AiLevel } from '@/game/types'
import { createInitialState } from '@/game/board'
import { placeStone } from '@/game/rules'

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
const enabled = env?.AI_BENCH === '1'
const games = Number(env?.AI_BENCH_GAMES ?? 100)

type Summary = {
  wins: number
  whiteWins: number
  whiteGames: number
  times: number[]
  depths: number[]
}

function series(strong: AiLevel, weak: AiLevel): { strong: Summary; weakTimes: number[]; weakDepths: number[] } {
  const summary: Summary = { wins: 0, whiteWins: 0, whiteGames: 0, times: [], depths: [] }
  const weakTimes: number[] = []
  const weakDepths: number[] = []
  for (let index = 0; index < games; index += 1) {
    const strongWhite = index % 2 === 1
    const black = strongWhite ? weak : strong
    const white = strongWhite ? strong : weak
    let state = createInitialState()
    let guard = 0
    while (state.status === 'playing' && guard < 225) {
      guard += 1
      const level = state.currentPlayer === 'black' ? black : white
      const started = performance.now()
      const move = chooseMove({
        state,
        level,
        seed: (index * 997 + state.moves.length * 13 + 1) >>> 0,
      })
      const elapsed = performance.now() - started
      if (level === strong) {
        summary.times.push(elapsed)
        summary.depths.push(move.stats.depth)
      } else {
        weakTimes.push(elapsed)
        weakDepths.push(move.stats.depth)
      }
      const placed = placeStone(state, move.point)
      if (!placed.ok) throw new Error('自对弈落子失败')
      state = placed.state
    }
    const strongWon = state.winner === (strongWhite ? 'white' : 'black')
    if (strongWon) summary.wins += 1
    if (strongWhite) {
      summary.whiteGames += 1
      if (strongWon) summary.whiteWins += 1
    }
  }
  return { strong: summary, weakTimes, weakDepths }
}

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function report(name: string, values: number[], depths: number[]) {
  const depth = depths.length ? average(depths) : 0
  console.info(
    `${name} 平均 ${average(values).toFixed(1)} ms，最长 ${Math.max(...values, 0).toFixed(1)} ms，平均深度 ${depth.toFixed(2)}`,
  )
}

describe.skipIf(!enabled)('难度梯度', () => {
  it(
    '强的一方总胜率不低于 80%，执白不低于 60%',
    () => {
      const hard = series('hard', 'medium')
      const medium = series('medium', 'easy')
      report('高级', hard.strong.times, hard.strong.depths)
      report('中等（对高级）', hard.weakTimes, hard.weakDepths)
      report('中等（对简单）', medium.strong.times, medium.strong.depths)
      report('简单', medium.weakTimes, medium.weakDepths)
      const mediumTimes = [...hard.weakTimes, ...medium.strong.times]
      const text = [
        `高级胜中等 ${hard.strong.wins}/${games}，执白 ${hard.strong.whiteWins}/${hard.strong.whiteGames}`,
        `中等胜简单 ${medium.strong.wins}/${games}，执白 ${medium.strong.whiteWins}/${medium.strong.whiteGames}`,
        `高级平均 ${average(hard.strong.times).toFixed(1)} ms，最长 ${Math.max(...hard.strong.times, 0).toFixed(1)} ms，平均深度 ${average(hard.strong.depths).toFixed(2)}`,
        `中等平均 ${average(mediumTimes).toFixed(1)} ms，最长 ${Math.max(...mediumTimes, 0).toFixed(1)} ms`,
        `简单平均 ${average(medium.weakTimes).toFixed(1)} ms，最长 ${Math.max(...medium.weakTimes, 0).toFixed(1)} ms`,
      ].join('\n')
      ;(globalThis as { process?: { stdout?: { write: (chunk: string) => void } } }).process?.stdout?.write(`${text}\n`)
      expect(hard.strong.wins / games, text).toBeGreaterThanOrEqual(0.8)
      expect(hard.strong.whiteWins / hard.strong.whiteGames).toBeGreaterThanOrEqual(0.6)
      expect(medium.strong.wins / games).toBeGreaterThanOrEqual(0.8)
      expect(medium.strong.whiteWins / medium.strong.whiteGames).toBeGreaterThanOrEqual(0.6)
    },
    60 * 60 * 1000,
  )
})
