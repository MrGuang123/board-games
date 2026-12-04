import { pieceAt, sameSquare } from '@/xiangqi/board'
import { legalMoves, moveReason } from '@/xiangqi/rules'
import type { Move, Square, XiangqiState } from '@/xiangqi/types'

export type Selection = { from: Square | null, preview: Square | null, message: string | null }
export type ClickResult = { selection: Selection, move: Move | null }

export const emptySelection: Selection = { from: null, preview: null, message: null }

export function clickSquare(state: XiangqiState, selection: Selection, square: Square, confirm: boolean): ClickResult {
  if (state.status !== 'playing') return { selection: { ...emptySelection, message: '这局已经结束。' }, move: null }
  const piece = pieceAt(state.board, square)
  if (piece?.side === state.turn) {
    if (selection.from && sameSquare(selection.from, square)) return { selection: emptySelection, move: null }
    return { selection: { from: square, preview: null, message: null }, move: null }
  }
  if (!selection.from) {
    return { selection: { ...emptySelection, message: piece ? '这是对方的棋子。' : '先选自己的棋子。' }, move: null }
  }
  const move = { from: selection.from, to: square }
  const reason = moveReason(state, move)
  if (reason) return { selection: { from: selection.from, preview: null, message: reason }, move: null }
  if (confirm && !(selection.preview && sameSquare(selection.preview, square))) {
    return { selection: { from: selection.from, preview: square, message: null }, move: null }
  }
  return { selection: emptySelection, move }
}

export function destinations(state: XiangqiState, from: Square | null): Array<{ square: Square, capture: boolean }> {
  if (!from || state.status !== 'playing') return []
  return legalMoves(state)
    .filter((move) => sameSquare(move.from, from))
    .map((move) => ({ square: move.to, capture: Boolean(pieceAt(state.board, move.to)) }))
}
