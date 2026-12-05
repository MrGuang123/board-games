import { chooseCheckersMove } from '@/checkers/ai/engine'
import { moveProgress } from '@/checkers/ai/evaluate'
import { directionBetween, hole, neighbor } from '@/checkers/board'
import { applyMove, iterateDistinctMoves, moveEnd, PIECE_COUNT, targetCount, targetRegion } from '@/checkers/rules'
import type { CheckersState, Move } from '@/checkers/types'

export type CheckersHint = {
  move: Move
  kind: 'win' | 'enterCamp' | 'jump' | 'bridge' | 'suggestion'
  bridge?: string
  supported?: string
}

function jumpedHole(from: string, to: string) {
  const direction = directionBetween(from, to)
  return direction ? neighbor(from, direction)?.id : undefined
}

function winningMove(state: CheckersState): Move | null {
  const goal = targetRegion(state.turn)
  for (const move of iterateDistinctMoves(state)) {
    if (!move || hole(move.from).region === goal || hole(moveEnd(move)).region !== goal) continue
    const applied = applyMove(state, move)
    if (applied.ok && applied.state.winner === state.turn) return move
  }
  return null
}

function supportedPiece(state: CheckersState, after: CheckersState, bridge: string) {
  for (const next of iterateDistinctMoves(after, state.turn)) {
    if (next?.kind !== 'jump' || next.from === bridge || moveProgress(next, state.turn) <= 0) continue
    const firstLanding = next.path[0]
    if (jumpedHole(next.from, firstLanding) === bridge) return next.from
  }
  return undefined
}

export function chooseCheckersHint(state: CheckersState): CheckersHint | null {
  if (state.status !== 'playing') return null
  const beforeCount = targetCount(state.occupants, state.turn)
  const win = beforeCount === PIECE_COUNT - 1 ? winningMove(state) : null
  const move = win ?? chooseCheckersMove(state, 'intermediate')
  if (!move) return null

  const applied = applyMove(state, move)
  if (!applied.ok) return null
  const after = applied.state
  const bridge = move.kind === 'jump' ? jumpedHole(move.from, move.path[0]) : undefined
  if (after.winner === state.turn) return { move, kind: 'win', bridge }
  if (targetCount(after.occupants, state.turn) > beforeCount) return { move, kind: 'enterCamp', bridge }
  if (move.kind === 'jump') return { move, kind: 'jump', bridge }

  const supported = supportedPiece(state, after, move.to)
  return supported ? { move, kind: 'bridge', supported } : { move, kind: 'suggestion' }
}
