import { createRandom, pickIndex } from '@/ai/random'
import { capturePriority, evaluate } from '@/xiangqi/ai/evaluate'
import type { XiangqiAiLevel } from '@/xiangqi/match'
import { applyMove, givesCheck, iterateLegalMoves } from '@/xiangqi/rules'
import type { Move, XiangqiState } from '@/xiangqi/types'

const budgets = {
  beginner: { timeMs: 100, maxNodes: 500, depth: 1, extension: 0 },
  intermediate: { timeMs: 350, maxNodes: 1_800, depth: 2, extension: 0 },
  advanced: { timeMs: 1_000, maxNodes: 5_500, depth: 5, extension: 2 },
} satisfies Record<XiangqiAiLevel, { timeMs: number, maxNodes: number, depth: number, extension: number }>

const WIN = 100_000

type SearchOptions = { seed?: number, now?: () => number, maxNodes?: number, timeMs?: number }
type SearchResult = { move: Move | null, depth: number, nodes: number }
type Candidate = { move: Move, priority: number }

export function chooseXiangqiMove(state: XiangqiState, level: XiangqiAiLevel, options?: SearchOptions): Move | null {
  return searchXiangqiMove(state, level, options).move
}

export function searchXiangqiMove(state: XiangqiState, level: XiangqiAiLevel, options: SearchOptions = {}): SearchResult {
  const budget = budgets[level]
  const now = options.now ?? (() => performance.now())
  const deadline = now() + (options.timeMs ?? budget.timeMs)
  const maxNodes = options.maxNodes ?? budget.maxNodes
  let nodes = 0
  const expired = () => nodes >= maxNodes || now() >= deadline

  const root = rankedMoves(state, false, level === 'advanced', expired)
  let move = root.candidates[0]?.move ?? null
  let depth = 0
  if (!root.complete || root.candidates.length <= 1 || !move) return { move, depth, nodes }

  const positions = new Map<Move, XiangqiState>()
  for (let limit = 1; limit <= budget.depth; limit += 1) {
    const result = pickRoot(limit, move)
    if (!result) break
    move = result.move
    depth = limit
    if (result.score >= WIN - limit) break
  }
  return { move, depth, nodes }

  function pickRoot(limit: number, previous: Move) {
    const ordered = [previous, ...root.candidates.map(({ move: candidate }) => candidate).filter((candidate) => candidate !== previous)]
    let bestScore = -Infinity
    let best: Move | null = null
    const initialScores: Array<{ move: Move, score: number, outcome: XiangqiState['status'] }> = []
    let bestOutcome: XiangqiState['status'] = 'playing'
    const extend = limit === 1 ? 0 : budget.extension

    for (const candidate of ordered) {
      if (expired()) return null
      let next = positions.get(candidate)
      if (!next) {
        const applied = applyMove(state, candidate)
        if (!applied.ok) continue
        next = applied.state
        positions.set(candidate, next)
      }
      const reply = search(next, limit - 1, extend, 1, -Infinity, -bestScore)
      if (reply === null) return null
      const score = -reply
      if (score === WIN - 1) return { move: candidate, score }
      if (level === 'beginner') initialScores.push({ move: candidate, score, outcome: next.status })
      if (score > bestScore) {
        bestScore = score
        best = candidate
        bestOutcome = next.status
      }
    }
    if (!best) return null
    if (level === 'beginner' && bestOutcome === 'playing') {
      const near = initialScores.filter(({ score, outcome }) => outcome === 'playing' && score >= bestScore - 6)
      best = near[pickIndex(near.length, createRandom(options.seed ?? 1))].move
    }
    return { move: best, score: bestScore }
  }

  function search(position: XiangqiState, remaining: number, extend: number, ply: number, low: number, high: number): number | null {
    if (expired()) return null
    nodes += 1
    if (position.status === 'draw') return 0
    if (position.status === 'won') return position.winner === position.turn ? WIN - ply : ply - WIN

    let alpha = low
    let best = -Infinity
    const quiet = remaining === 0
    if (quiet && extend === 0) return evaluate(position, position.turn, level)
    if (quiet && !position.inCheck) {
      best = evaluate(position, position.turn, level)
      if (best >= high) return best
      alpha = Math.max(alpha, best)
    }

    const orderChecks = !quiet && remaining > 1 && level === 'advanced'
    const { candidates, complete } = rankedMoves(position, quiet && !position.inCheck, orderChecks, expired)
    if (!complete) return null
    for (const { move: candidate } of candidates) {
      if (expired()) return null
      const applied = applyMove(position, candidate)
      if (!applied.ok) continue
      const score = search(applied.state, Math.max(0, remaining - 1), quiet ? extend - 1 : extend, ply + 1, -high, -alpha)
      if (score === null) return null
      best = Math.max(best, -score)
      if (best >= high) break
      alpha = Math.max(alpha, best)
    }
    return best === -Infinity ? evaluate(position, position.turn, level) : best
  }
}

function rankedMoves(state: XiangqiState, capturesOnly: boolean, orderChecks: boolean, expired: () => boolean) {
  const candidates: Candidate[] = []
  let complete = true
  for (const candidate of iterateLegalMoves(state, capturesOnly)) {
    if (expired()) {
      if (candidate && candidates.length === 0) candidates.push({ move: candidate, priority: 0 })
      if (candidates.length > 0 || capturesOnly) {
        complete = false
        break
      }
    }
    if (!candidate) continue
    const priority = capturePriority(state.board, candidate) + (orderChecks && givesCheck(state, candidate) ? 500 : 0)
    candidates.push({ move: candidate, priority })
  }
  candidates.sort((left, right) => right.priority - left.priority)
  return { candidates, complete }
}
