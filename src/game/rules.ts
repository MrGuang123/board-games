import { BOARD_SIZE, WIN_LENGTH } from '@/content/board'
import { getCell, isInside, toIndex } from '@/game/board'
import type { Cell, GameState, PlaceResult, Player, Point, WinLine } from '@/game/types'

const DIRECTIONS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: -1 },
]

function opposite(player: Player): Player {
  return player === 'black' ? 'white' : 'black'
}

function lineFrom(board: Cell[], origin: Point, player: Player, direction: Point): WinLine | null {
  const negative: Point[] = []
  for (let step = 1; ; step += 1) {
    const next = { x: origin.x - direction.x * step, y: origin.y - direction.y * step }
    if (!isInside(next) || getCell(board, next) !== player) break
    negative.push(next)
  }

  const positive: Point[] = []
  for (let step = 1; ; step += 1) {
    const next = { x: origin.x + direction.x * step, y: origin.y + direction.y * step }
    if (!isInside(next) || getCell(board, next) !== player) break
    positive.push(next)
  }

  const line = [...negative.reverse(), { x: origin.x, y: origin.y }, ...positive]
  return line.length >= WIN_LENGTH ? line : null
}

export function findWinLines(board: Cell[], point: Point): WinLine[] {
  const player = getCell(board, point)
  if (!player) return []
  const lines: WinLine[] = []
  for (const direction of DIRECTIONS) {
    const line = lineFrom(board, point, player, direction)
    if (line) lines.push(line)
  }
  return lines
}

export function placeStone(state: GameState, point: Point): PlaceResult {
  if (state.status !== 'playing') return { ok: false, reason: 'game_over' }
  if (!isInside(point)) return { ok: false, reason: 'out_of_bounds' }
  if (getCell(state.board, point) !== null) return { ok: false, reason: 'occupied' }

  const board = state.board.slice()
  board[toIndex(point)] = state.currentPlayer
  const played = { x: point.x, y: point.y }
  const moves = [...state.moves, { point: played, player: state.currentPlayer }]
  const winLines = findWinLines(board, played)
  const won = winLines.length > 0
  const draw = !won && moves.length === BOARD_SIZE * BOARD_SIZE

  return {
    ok: true,
    state: {
      board,
      moves,
      currentPlayer: opposite(state.currentPlayer),
      status: won ? 'won' : draw ? 'draw' : 'playing',
      winner: won ? state.currentPlayer : null,
      winLines: won ? winLines : [],
    },
  }
}

export function undoRound(state: GameState, player: Player): GameState {
  if (!state.moves.some((move) => move.player === player)) return state
  let next = state
  while (next.moves.length > 0) {
    const last = next.moves[next.moves.length - 1]!
    next = undoMove(next)
    if (last.player === player) break
  }
  return next
}

export function undoMove(state: GameState): GameState {
  const last = state.moves.at(-1)
  if (!last) return state

  const board = state.board.slice()
  board[toIndex(last.point)] = null
  return {
    board,
    moves: state.moves.slice(0, -1),
    currentPlayer: last.player,
    status: 'playing',
    winner: null,
    winLines: [],
  }
}
