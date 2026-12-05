import { chooseXiangqiMove } from '@/xiangqi/ai/engine'
import { findGeneral, pieceAt, sameMove, sameSquare } from '@/xiangqi/board'
import { applyMove, iterateLegalMoves } from '@/xiangqi/rules'
import type { EndReason, Move, Piece, Square, XiangqiState } from '@/xiangqi/types'

export type XiangqiHint = {
  move: Move
  kind: 'win' | 'draw' | 'loss' | 'defend' | 'capture' | 'check' | 'suggestion'
  related: Square[]
  inCheck: boolean
  reason?: EndReason
  capture?: Piece
}

type Candidate = { move: Move; after: XiangqiState }

function hintKind(state: XiangqiState, after: XiangqiState, capture: Piece | null): XiangqiHint['kind'] {
  if (after.status === 'won') return after.winner === state.turn ? 'win' : 'loss'
  if (after.status === 'draw') return 'draw'
  if (state.inCheck) return 'defend'
  if (capture) return 'capture'
  return after.inCheck ? 'check' : 'suggestion'
}

function explainMove(state: XiangqiState, { move, after }: Candidate): XiangqiHint {
  const capture = pieceAt(state.board, move.to)
  const related = [move.from]
  const checkedGeneral = state.inCheck ? findGeneral(state.board, state.turn) : null
  if (checkedGeneral && !sameSquare(checkedGeneral, move.from)) related.push(checkedGeneral)
  return {
    move,
    kind: hintKind(state, after, capture),
    related,
    inCheck: state.inCheck,
    ...(after.reason ? { reason: after.reason } : {}),
    ...(capture ? { capture } : {}),
  }
}

export function chooseXiangqiHint(state: XiangqiState): XiangqiHint | null {
  if (state.status !== 'playing') return null

  const candidates: Candidate[] = []
  let losing: Candidate | undefined
  for (const move of iterateLegalMoves(state)) {
    if (!move) continue
    const result = applyMove(state, move)
    if (!result.ok) continue
    const candidate = { move, after: result.state }
    if (result.state.winner === state.turn) return explainMove(state, candidate)
    if (result.state.status === 'won') losing ??= candidate
    else candidates.push(candidate)
  }

  const [first] = candidates
  if (!first) return losing ? explainMove(state, losing) : null
  const preferred = candidates.length > 1 ? chooseXiangqiMove(state, 'intermediate') : null
  const chosen = preferred && candidates.find(({ move }) => sameMove(move, preferred))
  return explainMove(state, chosen || first)
}
