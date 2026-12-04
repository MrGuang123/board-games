import type { GameState, Player } from '@/game/types'
import { lineShapes, scoreShapes, threatOf, type Threat } from '@/ai/patterns'

export const SIZE = 15
export const CELLS = SIZE * SIZE

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]

export function packBoard(state: GameState): Int8Array {
  const board = new Int8Array(CELLS)
  for (let index = 0; index < CELLS; index += 1) {
    const cell = state.board[index]
    board[index] = cell === 'black' ? 1 : cell === 'white' ? 2 : 0
  }
  return board
}

export function playerCode(player: Player): number {
  return player === 'black' ? 1 : 2
}

export function codePlayer(code: number): Player {
  return code === 1 ? 'black' : 'white'
}

export function opponent(code: number): number {
  return code === 1 ? 2 : 1
}

export function toPoint(index: number): { x: number; y: number } {
  return { x: index % SIZE, y: (index / SIZE) | 0 }
}

export function hasFive(board: Int8Array, x: number, y: number, player: number): boolean {
  for (const [dx, dy] of DIRS) {
    let count = 1
    for (let step = 1; ; step += 1) {
      const nx = x + dx * step
      const ny = y + dy * step
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || board[ny * SIZE + nx] !== player) break
      count += 1
    }
    for (let step = 1; ; step += 1) {
      const nx = x - dx * step
      const ny = y - dy * step
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || board[ny * SIZE + nx] !== player) break
      count += 1
    }
    if (count >= 5) return true
  }
  return false
}

export function candidateIndices(board: Int8Array): number[] {
  let stones = 0
  const mark = new Uint8Array(CELLS)
  for (let index = 0; index < CELLS; index += 1) {
    if (board[index] === 0) continue
    stones += 1
    const x = index % SIZE
    const y = (index / SIZE) | 0
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue
        const next = ny * SIZE + nx
        if (board[next] === 0) mark[next] = 1
      }
    }
  }
  if (stones === 0) return [7 * SIZE + 7]
  const points: number[] = []
  for (let index = 0; index < CELLS; index += 1) if (mark[index]) points.push(index)
  return points
}

export function placementScore(board: Int8Array, index: number, player: number, defense: number): number {
  const x = index % SIZE
  const y = (index / SIZE) | 0
  const attack = scoreShapes(lineShapes(board, x, y, player))
  if (defense === 0) return attack
  return attack + defense * scoreShapes(lineShapes(board, x, y, opponent(player)))
}

export function placementThreat(board: Int8Array, index: number, player: number): Threat | null {
  const x = index % SIZE
  const y = (index / SIZE) | 0
  return threatOf(lineShapes(board, x, y, player))
}

export function winningIndices(board: Int8Array, player: number): number[] {
  const wins: number[] = []
  for (const index of candidateIndices(board)) {
    if (placementThreat(board, index, player) === 'five') wins.push(index)
  }
  return wins
}

export function minStoneDistance(board: Int8Array, index: number): number {
  const x = index % SIZE
  const y = (index / SIZE) | 0
  let best = 99
  for (let i = 0; i < CELLS; i += 1) {
    if (board[i] === 0) continue
    const distance = Math.max(Math.abs(x - (i % SIZE)), Math.abs(y - ((i / SIZE) | 0)))
    if (distance < best) best = distance
    if (best <= 1) return best
  }
  return best
}

const ATTACK_THREATS = new Set<Threat>(['openFour', 'doubleRush', 'rushThree'])

export function attackIndices(board: Int8Array, player: number, includeDoubleThree: boolean): number[] {
  const found: number[] = []
  for (const index of candidateIndices(board)) {
    const threat = placementThreat(board, index, player)
    if (!threat || threat === 'five') continue
    if (ATTACK_THREATS.has(threat) || (includeDoubleThree && threat === 'doubleThree')) found.push(index)
  }
  return found
}
