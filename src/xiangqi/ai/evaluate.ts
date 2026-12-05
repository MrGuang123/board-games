import { crossedRiver, onBoard, pieceAt } from '@/xiangqi/board'
import type { XiangqiAiLevel } from '@/xiangqi/match'
import type { Board, Kind, Move, Piece, Side, XiangqiState } from '@/xiangqi/types'

const pieceValues: Record<Kind, number> = {
  general: 0,
  advisor: 200,
  elephant: 200,
  soldier: 100,
  horse: 400,
  cannon: 450,
  chariot: 900,
}

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]

export function capturePriority(board: Board, move: Move): number {
  const target = pieceAt(board, move.to)
  if (!target) return 0
  const source = pieceAt(board, move.from)
  return 16 * pieceValues[target.kind] - (source ? pieceValues[source.kind] : 0) + 1_000
}

export function evaluate(state: XiangqiState, side: Side, level: XiangqiAiLevel): number {
  let score = 0
  for (let rank = 0; rank < state.board.length; rank += 1) {
    const row = state.board[rank]
    for (let file = 0; file < row.length; file += 1) {
      const piece = row[file]
      if (!piece) continue
      const value = evaluatePiece(state.board, piece, file, rank, level)
      score += piece.side === side ? value : -value
    }
  }
  return score
}

function evaluatePiece(board: Board, piece: Piece, file: number, rank: number, level: XiangqiAiLevel): number {
  const { kind, side } = piece
  const advance = side === 'red' ? 9 - rank : rank
  const central = 4 - Math.abs(file - 4)
  if (kind === 'soldier') {
    const crossed = crossedRiver(side, rank)
    return pieceValues.soldier + (crossed ? 80 : 0) + advance * 3 + central * (crossed ? 5 : 2)
      - (level !== 'beginner' && advance === 9 ? 20 : 0)
  }
  if (kind === 'horse') {
    const activity = level === 'beginner' ? 0 : openNeighbors(board, file, rank) * 5
    return pieceValues.horse + central * 7 + Math.min(advance, 6) * 5 + activity
  }
  if (kind === 'chariot' || kind === 'cannon') {
    const activity = level === 'beginner' ? 0 : openRays(board, file, rank) * (kind === 'chariot' ? 3 : 2)
    return pieceValues[kind] + central * 3 + Math.min(advance, 6) * 3 + activity
  }
  if (kind === 'general') return level === 'beginner' ? 0 : generalShelter(board, side, file, rank)
  return pieceValues[kind]
}

function openNeighbors(board: Board, file: number, rank: number): number {
  let count = 0
  for (const [df, dr] of directions) {
    if (onBoard(file + df, rank + dr) && !board[rank + dr][file + df]) count += 1
  }
  return count
}

function openRays(board: Board, file: number, rank: number): number {
  let count = 0
  for (const [df, dr] of directions) {
    for (let f = file + df, r = rank + dr; onBoard(f, r) && !board[r][f]; f += df, r += dr) count += 1
  }
  return count
}

function generalShelter(board: Board, side: Side, file: number, rank: number): number {
  let shelter = 0
  for (let r = Math.max(0, rank - 1); r <= Math.min(9, rank + 1); r += 1) {
    for (let f = Math.max(0, file - 1); f <= Math.min(8, file + 1); f += 1) {
      const guard = board[r][f]
      if (guard?.side === side && (guard.kind === 'advisor' || guard.kind === 'elephant')) shelter += 12
    }
  }
  return shelter - (side === 'red' ? 9 - rank : rank) * 6
}
