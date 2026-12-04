import { candidateIndices, hasFive, opponent, toPoint } from '@/ai/evaluate'
import { LEVELS } from '@/ai/levels'

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]

export type VcfHit = { index: number; steps: number }

function completions(board: Int8Array, x: number, y: number, player: number): number[] {
  const found: number[] = []
  const seen = new Uint8Array(board.length)
  for (const [dx, dy] of DIRS) {
    for (let step = -4; step <= 4; step += 1) {
      if (step === 0) continue
      const nx = x + dx * step
      const ny = y + dy * step
      if (nx < 0 || ny < 0 || nx >= 15 || ny >= 15) continue
      const index = ny * 15 + nx
      if (board[index] !== 0 || seen[index]) continue
      board[index] = player
      const win = hasFive(board, x, y, player)
      board[index] = 0
      if (!win) continue
      seen[index] = 1
      found.push(index)
    }
  }
  return found
}

type Force = { index: number; blocks: number[]; five: boolean }

function forcingMoves(board: Int8Array, player: number, deadline: number, now: () => number): Force[] {
  const moves: Force[] = []
  let seen = 0
  for (const index of candidateIndices(board)) {
    seen += 1
    if ((seen & 15) === 0 && now() >= deadline) return moves
    const x = index % 15
    const y = (index / 15) | 0
    board[index] = player
    const five = hasFive(board, x, y, player)
    const blocks = five ? [] : completions(board, x, y, player)
    board[index] = 0
    if (five || blocks.length > 0) moves.push({ index, blocks, five })
  }
  moves.sort((a, b) => {
    const score = (move: Force) => (move.five ? 3 : move.blocks.length >= 2 ? 2 : 1)
    return score(b) - score(a) || b.blocks.length - a.blocks.length || a.index - b.index
  })
  return moves
}

function defendable(board: Int8Array, block: number, defender: number): boolean {
  const x = block % 15
  const y = (block / 15) | 0
  board[block] = defender
  const won = hasFive(board, x, y, defender)
  board[block] = 0
  return !won
}

function search(
  board: Int8Array,
  player: number,
  stepsLeft: number,
  deadline: number,
  now: () => number,
): number | null {
  if (stepsLeft <= 0 || now() >= deadline) return null
  for (const move of forcingMoves(board, player, deadline, now)) {
    if (now() >= deadline) return null
    if (move.five) {
      if (stepsLeft >= 1) return move.index
      continue
    }
    if (move.blocks.length >= 2) {
      if (stepsLeft >= 2) return move.index
      continue
    }
    if (move.blocks.length !== 1 || stepsLeft < 2) continue
    const block = move.blocks[0]!
    const defender = opponent(player)
    if (!defendable(board, block, defender)) continue
    board[move.index] = player
    board[block] = defender
    const next = search(board, player, stepsLeft - 1, deadline, now)
    board[move.index] = 0
    board[block] = 0
    if (next !== null) return move.index
  }
  return null
}

export function findVcf(
  board: Int8Array,
  player: number,
  maxSteps = LEVELS.hard.vcfSteps,
  deadline = Number.POSITIVE_INFINITY,
  now: () => number = () => performance.now(),
): VcfHit | null {
  for (let steps = 1; steps <= maxSteps; steps += 1) {
    if (now() >= deadline) return null
    const index = search(board, player, steps, deadline, now)
    if (index !== null) return { index, steps }
  }
  return null
}

export function vcfPoint(board: Int8Array, player: number): { x: number; y: number } | null {
  const hit = findVcf(board, player)
  return hit ? toPoint(hit.index) : null
}
