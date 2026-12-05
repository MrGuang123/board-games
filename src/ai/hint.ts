import { codePlayer, opponent, packBoard, playerCode, toPoint, winningIndices } from '@/ai/evaluate'
import { chooseMedium } from '@/ai/heuristic'
import { directionalShape, OPEN_THREE } from '@/ai/patterns'
import { isInside, toIndex } from '@/game/board'
import { placeStone } from '@/game/rules'
import type { GameState, Point } from '@/game/types'

export type GomokuHint = {
  point: Point
  kind: 'win' | 'block' | 'multipleThreats' | 'openThree' | 'suggestion'
  related: Point[]
  threatCount?: number
}

const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const

function winningMoves(state: GameState, board: Int8Array, player: number) {
  return winningIndices(board, player).flatMap((index) => {
    const point = toPoint(index)
    const placed = placeStone(state, point)
    if (!placed.ok || placed.state.winner !== state.currentPlayer) return []
    const related = placed.state.winLines.flat().filter((stone) => toIndex(stone) !== index)
    return [{ point, related }]
  })
}

function uniqueStones(points: Point[]): Point[] {
  return [...new Map(points.map((point) => [toIndex(point), point])).values()]
}

function openThreeStones(board: Int8Array, player: number, point: Point): Point[] {
  for (const [dx, dy] of DIRECTIONS) {
    if (directionalShape(board, point.x, point.y, dx, dy, player) !== OPEN_THREE) continue
    const at = (offset: number): Point => ({ x: point.x + dx * offset, y: point.y + dy * offset })
    const cellAt = (offset: number) => {
      const square = at(offset)
      return isInside(square) ? board[toIndex(square)] : -1
    }
    // An open-four extension uses four consecutive squares and two empty ends.
    for (let start = -3; start <= 0; start += 1) {
      if (cellAt(start - 1) !== 0 || cellAt(start + 4) !== 0) continue
      const stones: Point[] = []
      let gaps = 0
      for (let offset = start; offset < start + 4; offset += 1) {
        if (offset === 0) continue
        const cell = cellAt(offset)
        if (cell === player) stones.push(at(offset))
        else if (cell === 0) gaps += 1
      }
      if (stones.length === 2 && gaps === 1) return stones
    }
  }
  return []
}

export function chooseGomokuHint(state: GameState): GomokuHint | null {
  if (state.status !== 'playing') return null
  const board = packBoard(state)
  const player = playerCode(state.currentPlayer)
  const [win] = winningMoves(state, board, player)
  if (win) return { point: win.point, kind: 'win', related: uniqueStones(win.related) }

  const rival = opponent(player)
  const threats = winningMoves({ ...state, currentPlayer: codePlayer(rival) }, board, rival)
  const [block] = threats
  if (block && placeStone(state, block.point).ok) {
    return {
      point: block.point,
      kind: threats.length === 1 ? 'block' : 'multipleThreats',
      related: uniqueStones(threats.flatMap(({ related }) => related)),
      threatCount: threats.length,
    }
  }

  const { point } = chooseMedium({ state, seed: 1 })
  if (!placeStone(state, point).ok) return null
  const related = openThreeStones(board, player, point)
  return { point, kind: related.length ? 'openThree' : 'suggestion', related }
}
