import { createRandom, pickIndex } from '@/ai/random'
import { hole } from '@/checkers/board'
import { evaluate, moveProgress } from '@/checkers/ai/evaluate'
import type { CheckersAiLevel } from '@/checkers/match'
import { applyMove, iterateDistinctMoves, moveEnd, opponent, PIECE_COUNT, targetCount, targetRegion } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

const settings = {
  beginner: { timeMs: 100, maxNodes: 1_000, depth: 1, rootWidth: Infinity, width: Infinity },
  intermediate: { timeMs: 350, maxNodes: 1_400, depth: 2, rootWidth: 18, width: 12 },
  advanced: { timeMs: 1_000, maxNodes: 4_000, depth: 4, rootWidth: 18, width: 8 },
} satisfies Record<CheckersAiLevel, { timeMs: number, maxNodes: number, depth: number, rootWidth: number, width: number }>

const WIN = 100_000

type SearchOptions = { seed?: number, now?: () => number, maxNodes?: number, timeMs?: number }
type SearchResult = { move: Move | null, depth: number, nodes: number }
type RankedMove = { move: Move, priority: number }

export function chooseCheckersMove(state: CheckersState, level: CheckersAiLevel, options?: SearchOptions): Move | null {
  return searchCheckersMove(state, level, options).move
}

export function searchCheckersMove(state: CheckersState, level: CheckersAiLevel, options: SearchOptions = {}): SearchResult {
  const config = settings[level]
  const now = options.now ?? (() => performance.now())
  const deadline = now() + (options.timeMs ?? config.timeMs)
  const maxNodes = options.maxNodes ?? config.maxNodes
  const side = state.turn
  let nodes = 0
  const expired = () => nodes >= maxNodes || now() >= deadline
  const root = rankMoves(state, expired)
  let move = root.moves[0]?.move ?? null
  let depth = 0
  if (root.complete && move) {
    for (let limit = 1; limit <= config.depth; limit += 1) {
      const result = searchRoot(root.moves, limit, move)
      if (!result) break
      move = result.move
      depth = limit
      if (result.score >= WIN - limit) break
    }
  }
  return { move, depth, nodes }

  function searchRoot(ranked: RankedMove[], limit: number, bestFromPrevious: Move) {
    const width = limit === 1 || withNinePiecesInCamp(state, opponent(side)) ? ranked.length : config.rootWidth
    const ordered = [bestFromPrevious, ...ranked.map((entry) => entry.move).filter((candidate) => candidate !== bestFromPrevious)]
    let bestScore = -Infinity
    let best: Move[] = []
    for (const candidate of ordered.slice(0, width)) {
      if (expired()) return null
      nodes += 1
      const applied = applyMove(state, candidate)
      if (!applied.ok) continue
      const score = visit(applied.state, limit - 1, 1, bestScore, Infinity)
      if (score === null) return null
      if (score === WIN - 1) return { move: candidate, score }
      if (score > bestScore) {
        bestScore = score
        best = [candidate]
      } else if (limit === 1 && score === bestScore) {
        best.push(candidate)
      }
    }
    if (!best.length) return null
    const random = createRandom(options.seed ?? 1)
    const index = level === 'beginner' ? pickIndex(best.length, random) : 0
    return { move: best[index], score: bestScore }
  }

  function visit(position: CheckersState, remaining: number, ply: number, alpha: number, beta: number): number | null {
    if (position.status === 'draw') return 0
    if (position.status === 'won') return position.winner === side ? WIN - ply : ply - WIN
    if (remaining === 0) return evaluate(position, side, level)
    if (expired()) return null

    const { moves, complete } = rankMoves(position, expired)
    if (!complete) return null
    if (!moves.length) return evaluate(position, side, level)
    const maximizing = position.turn === side
    let best = maximizing ? -Infinity : Infinity
    const width = withNinePiecesInCamp(position, opponent(position.turn)) ? moves.length : config.width
    for (const { move: candidate } of moves.slice(0, width)) {
      if (expired()) return null
      nodes += 1
      const applied = applyMove(position, candidate)
      if (!applied.ok) continue
      const score = visit(applied.state, remaining - 1, ply + 1, alpha, beta)
      if (score === null) return null
      if (maximizing) {
        best = Math.max(best, score)
        alpha = Math.max(alpha, best)
      } else {
        best = Math.min(best, score)
        beta = Math.min(beta, best)
      }
      if (alpha >= beta) break
    }
    return best
  }
}

function rankMoves(state: CheckersState, expired: () => boolean): { moves: RankedMove[], complete: boolean } {
  const moves: RankedMove[] = []
  const camp = targetRegion(state.turn)
  const canFinish = withNinePiecesInCamp(state, state.turn)
  let complete = true
  for (const move of iterateDistinctMoves(state)) {
    if (moves.length && expired()) {
      complete = false
      break
    }
    if (!move) continue
    const priority = completesCamp(move, canFinish, camp) ? WIN : moveProgress(move, state.turn)
    moves.push({ move, priority })
  }
  moves.sort((left, right) => right.priority - left.priority)
  return { moves, complete }
}

function completesCamp(move: Move, canFinish: boolean, camp: ReturnType<typeof targetRegion>): boolean {
  return canFinish && hole(move.from).region !== camp && hole(moveEnd(move)).region === camp
}

function withNinePiecesInCamp(state: CheckersState, side: Side): boolean {
  return targetCount(state.occupants, side) === PIECE_COUNT - 1
}
