import { BOARD_SIZE } from '@/content/board'
import { createInitialState } from '@/game/board'
import { formatPoint } from '@/game/notation'
import { findWinLines, placeStone } from '@/game/rules'
import type { GameState, Move, Player, Point } from '@/game/types'

export function replayMoves(moves: readonly Move[]): GameState[] | null {
  const states = [createInitialState()]
  for (const move of moves) {
    const before = states.at(-1)!
    if (before.currentPlayer !== move.player) return null
    const placed = placeStone(before, move.point)
    if (!placed.ok) return null
    states.push(placed.state)
  }
  return states
}

function winningPoints(state: GameState, player: Player): Point[] {
  const board = state.board.slice()
  const points: Point[] = []
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== null) continue
    const point = { x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) }
    board[index] = player
    if (findWinLines(board, point).length > 0) points.push(point)
    board[index] = null
  }
  return points
}

function color(player: Player) {
  return player === 'black' ? '黑棋' : '白棋'
}

export function explainReplayMove(before: GameState, after: GameState): {
  text: string
  points: Point[]
} | null {
  const last = after.moves.at(-1)
  if (!last) return null
  if (after.status === 'won') {
    return { text: `${color(last.player)}在 ${formatPoint(last.point)} 落子，连成五颗或更多，赢了这一局。`, points: [] }
  }
  if (after.status === 'draw') return { text: '棋盘下满，双方都没有连成五颗。', points: [] }

  const threats = winningPoints(before, after.currentPlayer)
  if (threats.length === 0) return null
  const remaining = winningPoints(after, after.currentPlayer)
  if (remaining.length === 0) {
    return {
      text: `这一手占住了 ${formatPoint(last.point)}，挡住了${color(after.currentPlayer)}下一手成五的机会。`,
      points: [],
    }
  }

  const defenses = threats.filter((point) => {
    const tried = placeStone(before, point)
    return tried.ok && tried.state.status === 'playing' && winningPoints(tried.state, after.currentPlayer).length === 0
  })
  if (defenses.length === 0) return null
  return {
    text: `这一手可以先下在 ${defenses.map(formatPoint).join('、')}，挡住${color(after.currentPlayer)}下一手成五。`,
    points: defenses,
  }
}
