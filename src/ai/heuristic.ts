import type { Point } from '@/game/types'
import {
  attackIndices,
  candidateIndices,
  minStoneDistance,
  opponent,
  packBoard,
  placementScore,
  placementThreat,
  playerCode,
  toPoint,
  winningIndices,
} from '@/ai/evaluate'
import { LEVELS } from '@/ai/levels'
import { createRandom, pickIndex } from '@/ai/random'
import type { ChooseMoveInput, ChooseMoveResult } from '@/ai/types'

type Scored = { index: number; score: number }

function nearbyCenter(random: () => number): number {
  const nearby: number[] = []
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) nearby.push((7 + dy) * 15 + (7 + dx))
  }
  return nearby[pickIndex(nearby.length, random)]!
}

function rank(board: Int8Array, player: number, defense: number, moves: number): Scored[] {
  return candidateIndices(board)
    .map((index) => ({
      index,
      score: placementScore(board, index, player, defense) + openingBonus(board, index, moves),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
}

function openingBonus(board: Int8Array, index: number, moves: number): number {
  if (moves >= 2) return 0
  const distance = minStoneDistance(board, index)
  if (distance <= 1) return 5_000
  if (distance === 2) return 200
  return 0
}

function weighted(items: Scored[], count: number, random: () => number): number {
  const pool = items.slice(0, Math.max(1, count))
  let total = 0
  const weights = pool.map((item) => Math.max(item.score, 1))
  for (const weight of weights) total += weight
  let roll = random() * total
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i]!
    if (roll <= 0) return pool[i]!.index
  }
  return pool[pool.length - 1]!.index
}

function amongClose(items: Scored[], ratio: number, random: () => number): number {
  const best = items[0]?.score ?? 0
  const pool = items.filter((item) => item.score >= best * ratio)
  return pool[pickIndex(Math.max(pool.length, 1), random)]!.index
}

function bestListed(indices: number[], ranked: Scored[], random: () => number): number {
  const wanted = new Set(indices)
  const pool = ranked.filter((item) => wanted.has(item.index))
  if (pool.length === 0) return indices[0]!
  return amongClose(pool, LEVELS.medium.closeRatio, random)
}

function resolves(board: Int8Array, index: number, player: number): boolean {
  const next = board.slice()
  next[index] = player
  return attackIndices(next, opponent(player), false).length === 0
}

function finish(index: number, started: number, now: (() => number) | undefined, nodes: number): ChooseMoveResult {
  const point: Point = toPoint(index)
  const clock = now ?? (() => performance.now())
  return { point, stats: { ms: clock() - started, depth: 1, nodes } }
}

export function chooseHeuristic(input: ChooseMoveInput & { level: 'easy' | 'medium' }): ChooseMoveResult {
  const clock = input.now ?? (() => performance.now())
  const started = clock()
  const board = packBoard(input.state)
  const player = playerCode(input.state.currentPlayer)
  const random = createRandom(input.seed)
  const moves = input.state.moves.length
  const defense = LEVELS[input.level].defense

  if (board.every((cell) => cell === 0)) {
    const index = input.level === 'easy' ? nearbyCenter(random) : 7 * 15 + 7
    return finish(index, started, input.now, 1)
  }

  const wins = winningIndices(board, player)
  if (wins.length > 0) return finish(wins[0]!, started, input.now, wins.length)

  const blocks = winningIndices(board, opponent(player))
  const missed = input.level === 'easy' && blocks.length > 0 && random() < LEVELS.easy.missRate
  if (blocks.length > 0 && !missed) {
    const rankedBlocks = blocks
      .map((index) => ({ index, score: placementScore(board, index, player, defense) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
    return finish(rankedBlocks[0]!.index, started, input.now, blocks.length)
  }

  const hidden = new Set(missed ? blocks : [])
  const ranked = rank(board, player, defense, moves).filter((item) => !hidden.has(item.index))
  if (ranked.length === 0) {
    const fallback = candidateIndices(board).find((index) => !hidden.has(index)) ?? 7 * 15 + 7
    return finish(fallback, started, input.now, 1)
  }

  if (input.level === 'medium') {
    const ownAttack = attackIndices(board, player, false)
    if (ownAttack.length > 0) return finish(bestListed(ownAttack, ranked, random), started, input.now, ranked.length)
    const oppAttack = attackIndices(board, opponent(player), false)
    if (oppAttack.length > 0) {
      const answers = ranked.filter((item) => resolves(board, item.index, player))
      if (answers.length > 0) return finish(amongClose(answers, LEVELS.medium.closeRatio, random), started, input.now, ranked.length)
    }
    const doubles = ranked.filter((item) => placementThreat(board, item.index, player) === 'doubleThree')
    if (doubles.length > 0) return finish(amongClose(doubles, LEVELS.medium.closeRatio, random), started, input.now, ranked.length)
    return finish(amongClose(ranked, LEVELS.medium.closeRatio, random), started, input.now, ranked.length)
  }

  return finish(weighted(ranked, LEVELS.easy.topRandom, random), started, input.now, ranked.length)
}

export function chooseEasy(input: Omit<ChooseMoveInput, 'level'>): ChooseMoveResult {
  return chooseHeuristic({ ...input, level: 'easy' })
}

export function chooseMedium(input: Omit<ChooseMoveInput, 'level'>): ChooseMoveResult {
  return chooseHeuristic({ ...input, level: 'medium' })
}
