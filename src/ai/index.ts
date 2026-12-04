import {
  candidateIndices,
  opponent,
  packBoard,
  placementScore,
  playerCode,
  toPoint,
  winningIndices,
} from '@/ai/evaluate'
import { chooseHeuristic } from '@/ai/heuristic'
import { LEVELS } from '@/ai/levels'
import { searchBest } from '@/ai/search'
import type { ChooseMoveInput, ChooseMoveResult } from '@/ai/types'
import { findVcf } from '@/ai/vcf'

function result(index: number, started: number, now: () => number, depth: number, nodes: number): ChooseMoveResult {
  return { point: toPoint(index), stats: { ms: now() - started, depth, nodes } }
}

export function chooseMove(input: ChooseMoveInput): ChooseMoveResult {
  if (input.level === 'easy' || input.level === 'medium') return chooseHeuristic({ ...input, level: input.level })
  const now = input.now ?? (() => performance.now())
  const started = now()
  if (input.state.moves.length < 2) {
    const opening = chooseHeuristic({ ...input, level: 'medium', now })
    return { point: opening.point, stats: { ...opening.stats, ms: now() - started } }
  }

  const board = packBoard(input.state)
  const player = playerCode(input.state.currentPlayer)
  const wins = winningIndices(board, player)
  if (wins.length > 0) return result(wins[0]!, started, now, 1, wins.length)
  const blocks = winningIndices(board, opponent(player))
  if (blocks.length > 0) {
    const ranked = blocks
      .map((index) => ({ index, score: placementScore(board, index, player, 1) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
    return result(ranked[0]!.index, started, now, 1, blocks.length)
  }

  const budget = input.budgetMs ?? LEVELS.hard.budgetMs
  const deadline = started + budget
  const vcf = findVcf(board, player, LEVELS.hard.vcfSteps, deadline, now)
  if (vcf) return result(vcf.index, started, now, vcf.steps, 1)

  const ranked = candidateIndices(board)
    .map((index) => ({ index, score: placementScore(board, index, player, 1) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
  const fallback = ranked[0]?.index ?? 7 * 15 + 7
  const searched = searchBest(board, player, Math.max(0, deadline - now()), now, fallback)
  return result(searched.index, started, now, searched.depth, searched.nodes)
}

export { chooseEasy, chooseMedium } from '@/ai/heuristic'
