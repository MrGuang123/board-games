import { CELLS, candidateIndices, hasFive, opponent, placementScore } from '@/ai/evaluate'
import { LEVELS } from '@/ai/levels'
import { directionalShape, shapeScore } from '@/ai/patterns'

const WIN = 100_000_000
const WIDTH = LEVELS.hard.width
const ATTACK = LEVELS.hard.attackWeight

class TimeUp extends Error {
  constructor() {
    super('time')
    this.name = 'TimeUp'
  }
}

type Line = { indices: number[]; dx: number; dy: number }

const LINES: Line[] = []
const THROUGH: number[][] = Array.from({ length: CELLS }, () => [])

function addLine(indices: number[], dx: number, dy: number) {
  if (indices.length < 2) return
  const id = LINES.length
  LINES.push({ indices, dx, dy })
  for (const index of indices) THROUGH[index]!.push(id)
}

for (let y = 0; y < 15; y += 1) {
  const indices: number[] = []
  for (let x = 0; x < 15; x += 1) indices.push(y * 15 + x)
  addLine(indices, 1, 0)
}
for (let x = 0; x < 15; x += 1) {
  const indices: number[] = []
  for (let y = 0; y < 15; y += 1) indices.push(y * 15 + x)
  addLine(indices, 0, 1)
}
for (let y0 = 0; y0 < 15; y0 += 1) {
  const indices: number[] = []
  for (let x = 0, y = y0; x < 15 && y < 15; x += 1, y += 1) indices.push(y * 15 + x)
  addLine(indices, 1, 1)
}
for (let x0 = 1; x0 < 15; x0 += 1) {
  const indices: number[] = []
  for (let x = x0, y = 0; x < 15 && y < 15; x += 1, y += 1) indices.push(y * 15 + x)
  addLine(indices, 1, 1)
}
for (let y0 = 0; y0 < 15; y0 += 1) {
  const indices: number[] = []
  for (let x = 0, y = y0; x < 15 && y >= 0; x += 1, y -= 1) indices.push(y * 15 + x)
  addLine(indices, 1, -1)
}
for (let x0 = 1; x0 < 15; x0 += 1) {
  const indices: number[] = []
  for (let x = x0, y = 14; x < 15 && y >= 0; x += 1, y -= 1) indices.push(y * 15 + x)
  addLine(indices, 1, -1)
}

function fillZobrist() {
  let state = 0x5f3759df
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (t ^ (t >>> 14)) >>> 0
  }
  const lo = [new Uint32Array(CELLS), new Uint32Array(CELLS)]
  const hi = [new Uint32Array(CELLS), new Uint32Array(CELLS)]
  for (let player = 0; player < 2; player += 1) {
    for (let index = 0; index < CELLS; index += 1) {
      lo[player]![index] = next()
      hi[player]![index] = next()
    }
  }
  return { lo, hi }
}

const ZOBRIST = fillZobrist()

type TTEntry = { depth: number; score: number; flag: number; move: number }

type Context = {
  board: Int8Array
  black: number
  white: number
  lineBlack: Int32Array
  lineWhite: Int32Array
  hashLo: number
  hashHi: number
  nodes: number
  deadline: number
  now: () => number
  tt: Map<bigint, TTEntry>
}

function scoreLine(ctx: Context, line: Line, player: number): number {
  let best = 0
  for (const index of line.indices) {
    if (ctx.board[index] !== player) continue
    const shape = directionalShape(ctx.board, index % 15, (index / 15) | 0, line.dx, line.dy, player)
    const value = shapeScore(shape)
    if (value > best) best = value
  }
  return best
}

function recompute(ctx: Context, id: number) {
  const line = LINES[id]!
  ctx.black -= ctx.lineBlack[id]!
  ctx.white -= ctx.lineWhite[id]!
  const black = scoreLine(ctx, line, 1)
  const white = scoreLine(ctx, line, 2)
  ctx.lineBlack[id] = black
  ctx.lineWhite[id] = white
  ctx.black += black
  ctx.white += white
}

function apply(ctx: Context, index: number, player: number) {
  ctx.board[index] = player
  const slot = player - 1
  ctx.hashLo ^= ZOBRIST.lo[slot]![index]!
  ctx.hashHi ^= ZOBRIST.hi[slot]![index]!
  for (const id of THROUGH[index]!) recompute(ctx, id)
}

function revert(ctx: Context, index: number, player: number) {
  ctx.board[index] = 0
  const slot = player - 1
  ctx.hashLo ^= ZOBRIST.lo[slot]![index]!
  ctx.hashHi ^= ZOBRIST.hi[slot]![index]!
  for (const id of THROUGH[index]!) recompute(ctx, id)
}

function evaluate(ctx: Context, side: number): number {
  const self = side === 1 ? ctx.black : ctx.white
  const other = side === 1 ? ctx.white : ctx.black
  return self * ATTACK - other
}

function ordered(ctx: Context, player: number, preferred: number | null): number[] {
  const scored = candidateIndices(ctx.board).map((index) => ({
    index,
    score: placementScore(ctx.board, index, player, 1) + (index === preferred ? 1_000_000_000 : 0),
  }))
  scored.sort((a, b) => b.score - a.score || a.index - b.index)
  const moves: number[] = []
  for (const item of scored) {
    if (moves.length >= WIDTH && item.score < 100_000 && item.index !== preferred) break
    moves.push(item.index)
  }
  return moves
}

function hashKey(ctx: Context): bigint {
  return (BigInt(ctx.hashHi >>> 0) << 32n) | BigInt(ctx.hashLo >>> 0)
}

function negamax(ctx: Context, depth: number, alpha: number, beta: number, side: number, ply: number): number {
  ctx.nodes += 1
  if (ctx.nodes > 80_000 || ctx.now() >= ctx.deadline) throw new TimeUp()
  const key = hashKey(ctx)
  const cached = ctx.tt.get(key)
  const alphaStart = alpha
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return cached.score
    if (cached.flag === 1) alpha = Math.max(alpha, cached.score)
    else beta = Math.min(beta, cached.score)
    if (alpha >= beta) return cached.score
  }
  if (depth === 0) return evaluate(ctx, side)

  const moves = ordered(ctx, side, cached?.move ?? null)
  if (moves.length === 0) return 0
  let best = -Infinity
  let bestMove = moves[0]!
  for (const index of moves) {
    apply(ctx, index, side)
    let score: number
    if (hasFive(ctx.board, index % 15, (index / 15) | 0, side)) score = WIN - ply
    else score = -negamax(ctx, depth - 1, -beta, -alpha, opponent(side), ply + 1)
    revert(ctx, index, side)
    if (score > best) {
      best = score
      bestMove = index
    }
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  const flag = best <= alphaStart ? 2 : best >= beta ? 1 : 0
  ctx.tt.set(key, { depth, score: best, flag, move: bestMove })
  return best
}

export type SearchHit = { index: number; depth: number; nodes: number }

export function searchBest(
  board: Int8Array,
  player: number,
  budgetMs: number,
  now: () => number,
  fallback: number,
): SearchHit {
  const ctx: Context = {
    board: board.slice(),
    black: 0,
    white: 0,
    lineBlack: new Int32Array(LINES.length),
    lineWhite: new Int32Array(LINES.length),
    hashLo: 0,
    hashHi: 0,
    nodes: 0,
    deadline: now() + budgetMs,
    now,
    tt: new Map(),
  }
  for (let index = 0; index < CELLS; index += 1) {
    const cell = ctx.board[index]!
    if (cell === 0) continue
    const slot = cell - 1
    ctx.hashLo ^= ZOBRIST.lo[slot]![index]!
    ctx.hashHi ^= ZOBRIST.hi[slot]![index]!
  }
  for (let id = 0; id < LINES.length; id += 1) recompute(ctx, id)

  let best = fallback
  let depthDone = 1
  let lastMs = 0
  const started = now()
  for (let depth = 2; depth <= 12; depth += 2) {
    const elapsed = now() - started
    if (elapsed >= budgetMs) break
    if (lastMs > 0 && elapsed + lastMs * 6 > budgetMs) break
    const began = now()
    try {
      const moves = ordered(ctx, player, best)
      if (moves.length === 0) break
      let alpha = -Infinity
      let score = -Infinity
      let choice = moves[0]!
      for (const index of moves) {
        if (now() >= ctx.deadline) throw new TimeUp()
        apply(ctx, index, player)
        let value: number
        if (hasFive(ctx.board, index % 15, (index / 15) | 0, player)) value = WIN
        else value = -negamax(ctx, depth - 1, -Infinity, -alpha, opponent(player), 1)
        revert(ctx, index, player)
        if (value > score) {
          score = value
          choice = index
        }
        if (value > alpha) alpha = value
      }
      best = choice
      depthDone = depth
      lastMs = now() - began
      if (Math.abs(score) > WIN / 2) break
    } catch (error) {
      if (error instanceof TimeUp) break
      throw error
    }
  }
  return { index: best, depth: depthDone, nodes: ctx.nodes }
}
