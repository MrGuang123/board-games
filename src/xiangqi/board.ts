import type { Board, Kind, Piece, Placement, Side, Square } from '@/xiangqi/types'

export const FILE_COUNT = 9
export const RANK_COUNT = 10
export const BOARD_WIDTH = 560
export const BOARD_HEIGHT = 624
export const ORIGIN_X = 56
export const ORIGIN_Y = 60
export const GRID = 56

const BACK_RANK: Kind[] = ['chariot', 'horse', 'elephant', 'advisor', 'general', 'advisor', 'elephant', 'horse', 'chariot']

export function onBoard(file: number, rank: number): boolean {
  return file >= 0 && file < FILE_COUNT && rank >= 0 && rank < RANK_COUNT
}

export function sameSquare(left: Square, right: Square): boolean {
  return left.file === right.file && left.rank === right.rank
}

export function sameMove(left: { from: Square, to: Square }, right: { from: Square, to: Square }): boolean {
  return sameSquare(left.from, right.from) && sameSquare(left.to, right.to)
}

export function emptyBoard(): Board {
  return Array.from({ length: RANK_COUNT }, () => Array.from({ length: FILE_COUNT }, () => null))
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)))
}

export function pieceAt(board: Board, square: Square): Piece | null {
  if (!onBoard(square.file, square.rank)) return null
  return board[square.rank][square.file]
}

export function inPalace(side: Side, square: Square): boolean {
  if (square.file < 3 || square.file > 5) return false
  return side === 'red' ? square.rank >= 7 && square.rank <= 9 : square.rank >= 0 && square.rank <= 2
}

export function crossedRiver(side: Side, rank: number): boolean {
  return side === 'red' ? rank <= 4 : rank >= 5
}

export function onOwnSide(side: Side, rank: number): boolean {
  return side === 'red' ? rank >= 5 : rank <= 4
}

export function initialPlacements(): Placement[] {
  const pieces: Placement[] = []
  for (let file = 0; file < FILE_COUNT; file += 1) {
    pieces.push({ file, rank: 0, side: 'black', kind: BACK_RANK[file] })
    pieces.push({ file, rank: 9, side: 'red', kind: BACK_RANK[file] })
  }
  for (const file of [1, 7]) {
    pieces.push({ file, rank: 2, side: 'black', kind: 'cannon' })
    pieces.push({ file, rank: 7, side: 'red', kind: 'cannon' })
  }
  for (const file of [0, 2, 4, 6, 8]) {
    pieces.push({ file, rank: 3, side: 'black', kind: 'soldier' })
    pieces.push({ file, rank: 6, side: 'red', kind: 'soldier' })
  }
  return pieces
}

export function placePieces(pieces: Placement[]): Board {
  const board = emptyBoard()
  for (const piece of pieces) {
    if (!onBoard(piece.file, piece.rank) || board[piece.rank][piece.file]) {
      throw new Error(`无效棋子 ${piece.file},${piece.rank}`)
    }
    board[piece.rank][piece.file] = { side: piece.side, kind: piece.kind }
  }
  return board
}

export function findGeneral(board: Board, side: Side): Square | null {
  for (let rank = 0; rank < RANK_COUNT; rank += 1) {
    for (let file = 0; file < FILE_COUNT; file += 1) {
      const piece = board[rank][file]
      if (piece?.side === side && piece.kind === 'general') return { file, rank }
    }
  }
  return null
}

export function pointOf(square: Square, flipped: boolean): { x: number, y: number } {
  const file = flipped ? FILE_COUNT - 1 - square.file : square.file
  const rank = flipped ? RANK_COUNT - 1 - square.rank : square.rank
  return { x: ORIGIN_X + GRID * file, y: ORIGIN_Y + GRID * rank }
}

export function moveFocus(square: Square, key: string, flipped: boolean): Square | null {
  const step = flipped
    ? { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    : { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const delta = step[key as keyof typeof step]
  if (!delta) return null
  const next = { file: square.file + delta[0], rank: square.rank + delta[1] }
  return onBoard(next.file, next.rank) ? next : null
}
