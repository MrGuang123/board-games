import { sameMove } from '@/xiangqi/board'
import { applyMove, createGame, legalMoves } from '@/xiangqi/rules'
import type { Kind, Move, Piece, Side, Square, XiangqiState } from '@/xiangqi/types'

const RED_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
const NAMES: Record<Side, Record<Kind, string>> = {
  red: { general: '帅', advisor: '仕', elephant: '相', horse: '马', chariot: '车', cannon: '炮', soldier: '兵' },
  black: { general: '将', advisor: '士', elephant: '象', horse: '马', chariot: '车', cannon: '炮', soldier: '卒' },
}

export type Notation = { base: string, line: string, ambiguous: boolean }

export function describeMove(state: XiangqiState, move: Move): Notation {
  const base = baseNotation(state, move)
  const ambiguous = legalMoves(state).some((other) => !sameMove(other, move) && baseNotation(state, other) === base)
  return { base, ambiguous, line: ambiguous ? `${base}（${originLabel(state.turn, move.from)}）` : base }
}

const notationCache = new WeakMap<readonly Move[], Notation[]>()

export function listNotations(moves: readonly Move[]): Notation[] {
  const saved = notationCache.get(moves)
  if (saved) return saved
  const notes: Notation[] = []
  let state = createGame()
  for (const move of moves) {
    notes.push(describeMove(state, move))
    const applied = applyMove(state, move)
    if (!applied.ok) break
    state = applied.state
  }
  notationCache.set(moves, notes)
  return notes
}

export function originLabel(side: Side, square: Square): string {
  const file = formatNumber(side, fileNumber(side, square.file))
  const line = side === 'red' ? 10 - square.rank : square.rank + 1
  return `自${file}路第${line}线`
}

function baseNotation(state: XiangqiState, move: Move): string {
  const piece = state.board[move.from.rank]?.[move.from.file]
  if (!piece || piece.side !== state.turn) return '无效着'
  return `${prefixOf(state, piece, move.from)}${actionOf(piece, move)}`
}

function prefixOf(state: XiangqiState, piece: Piece, from: Square): string {
  const name = NAMES[piece.side][piece.kind]
  const sameFile = squaresOf(state, piece)
    .filter((square) => square.file === from.file)
    .sort((left, right) => frontness(piece.side, left.rank) - frontness(piece.side, right.rank))
  if (sameFile.length <= 1) return `${name}${formatNumber(piece.side, fileNumber(piece.side, from.file))}`
  const index = sameFile.findIndex((square) => square.rank === from.rank)
  const marker = fileMarker(sameFile.length, index)
  return `${marker}${name}`
}

function fileMarker(count: number, index: number): string {
  if (count === 2) return index === 0 ? '前' : '后'
  if (count === 3) return ['前', '中', '后'][index] ?? '后'
  return ['前', '二', '三', '四', '五'][index] ?? '五'
}

function actionOf(piece: Piece, move: Move): string {
  if (move.from.rank === move.to.rank) return `平${formatNumber(piece.side, fileNumber(piece.side, move.to.file))}`
  const forward = piece.side === 'red' ? move.to.rank < move.from.rank : move.to.rank > move.from.rank
  const straight = move.from.file === move.to.file
  const usesSteps = piece.kind === 'chariot' || piece.kind === 'cannon' || piece.kind === 'soldier' || piece.kind === 'general'
  const amount = straight && usesSteps ? Math.abs(move.to.rank - move.from.rank) : fileNumber(piece.side, move.to.file)
  return `${forward ? '进' : '退'}${formatNumber(piece.side, amount)}`
}

function squaresOf(state: XiangqiState, piece: Piece): Square[] {
  const squares: Square[] = []
  state.board.forEach((row, rank) => {
    row.forEach((cell, file) => {
      if (cell?.side === piece.side && cell.kind === piece.kind) squares.push({ file, rank })
    })
  })
  return squares
}

function frontness(side: Side, rank: number): number {
  return side === 'red' ? rank : -rank
}

function fileNumber(side: Side, file: number): number {
  return side === 'red' ? 9 - file : file + 1
}

function formatNumber(side: Side, value: number): string {
  return side === 'red' ? RED_NUMBERS[value - 1] ?? String(value) : String(value)
}
