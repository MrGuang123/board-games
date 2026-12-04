import { BOARD_SIZE } from '@/content/board'
import type { Cell, GameState, Point } from '@/game/types'

export function createInitialState(): GameState {
  return {
    board: Array.from({ length: BOARD_SIZE * BOARD_SIZE }, () => null),
    moves: [],
    currentPlayer: 'black',
    status: 'playing',
    winner: null,
    winLines: [],
  }
}

export function isInside(point: Point): boolean {
  return (
    Number.isInteger(point.x) &&
    Number.isInteger(point.y) &&
    point.x >= 0 &&
    point.x < BOARD_SIZE &&
    point.y >= 0 &&
    point.y < BOARD_SIZE
  )
}

export function toIndex(point: Point): number {
  return point.y * BOARD_SIZE + point.x
}

export function getCell(board: Cell[], point: Point): Cell {
  if (!isInside(point)) return null
  return board[toIndex(point)] ?? null
}
