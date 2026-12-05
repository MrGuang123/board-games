import { hole, holesIn, isHole, neighbor, DIRS, HOLES } from '@/checkers/board'
import {
  CHECKERS_RULES_VERSION,
  type CheckersEvent,
  type CheckersState,
  type Move,
  type Occupants,
  type PieceSetup,
  type Side,
} from '@/checkers/types'

export const PIECE_COUNT = 10
export const STALL_LIMIT = 100

export function opponent(side: Side): Side {
  return side === 'coral' ? 'jade' : 'coral'
}

export function homeRegion(side: Side) {
  return side === 'coral' ? 'south' : 'north'
}

export function targetRegion(side: Side) {
  return side === 'coral' ? 'north' : 'south'
}

export function sameMove(left: Move, right: Move): boolean {
  if (left.kind !== right.kind || left.from !== right.from) return false
  if (left.kind === 'step' && right.kind === 'step') return left.to === right.to
  if (left.kind === 'jump' && right.kind === 'jump') {
    return left.path.length === right.path.length && left.path.every((id, index) => id === right.path[index])
  }
  return false
}

export function moveEnd(move: Move): string {
  return move.kind === 'step' ? move.to : move.path[move.path.length - 1]
}

export function targetCount(occupants: Occupants, side: Side): number {
  const region = targetRegion(side)
  let count = 0
  for (const [id, owner] of Object.entries(occupants)) {
    if (owner === side && hole(id).region === region) count += 1
  }
  return count
}

export function emptyTargetHoles(occupants: Occupants, side: Side): number {
  return holesIn(targetRegion(side)).filter((item) => !occupants[item.id]).length
}

export function playCount(events: CheckersEvent[]): number {
  return events.filter((event) => event.type === 'play').length
}

export function createGame(first: Side = 'coral'): CheckersState {
  const occupants: Occupants = {}
  for (const item of holesIn('south')) occupants[item.id] = 'coral'
  for (const item of holesIn('north')) occupants[item.id] = 'jade'
  return resolvePasses(blank(occupants, first, first))
}

export function createPosition(
  pieces: PieceSetup[],
  turn: Side = 'coral',
  options: { resolve?: boolean, first?: Side } = {},
): CheckersState {
  const occupants: Occupants = {}
  for (const piece of pieces) {
    if (!isHole(piece.hole) || occupants[piece.hole]) throw new Error(`无效棋子 ${piece.hole}`)
    occupants[piece.hole] = piece.side
  }
  const state = blank(occupants, turn, options.first ?? turn)
  return options.resolve === false ? state : resolvePasses(state)
}

const legalCache = new WeakMap<CheckersState, Partial<Record<Side, Move[]>>>()
const stepsByOrigin = new Map(HOLES.map(({ id }) => [id, DIRS.flatMap((dir) => {
  const to = neighbor(id, dir)
  return to ? [to.id] : []
})]))
const jumpsByOrigin = new Map(HOLES.map(({ id }) => [id, DIRS.flatMap((dir) => {
  const over = neighbor(id, dir)
  const to = over && neighbor(over.id, dir)
  return over && to ? [{ over: over.id, to: to.id }] : []
})]))

export function legalMoves(state: CheckersState, side: Side = state.turn): Move[] {
  if (state.status !== 'playing') return []
  const saved = legalCache.get(state)
  const hit = saved?.[side]
  if (hit) return hit
  const moves: Move[] = []
  for (const [id, owner] of Object.entries(state.occupants)) {
    if (owner !== side) continue
    for (const to of stepTargets(state.occupants, side, id)) moves.push({ kind: 'step', from: id, to })
    for (const path of jumpPaths(state.occupants, side, id)) moves.push({ kind: 'jump', from: id, path })
  }
  legalCache.set(state, { ...saved, [side]: moves })
  return moves
}

export function* iterateDistinctMoves(state: CheckersState, side: Side = state.turn): Generator<Move | null> {
  if (state.status !== 'playing') return
  for (const [from, owner] of Object.entries(state.occupants)) {
    if (owner !== side) continue
    yield null
    for (const to of stepTargets(state.occupants, side, from)) yield { kind: 'step', from, to }
  }
  for (const [from, owner] of Object.entries(state.occupants)) {
    if (owner !== side) continue
    for (const path of distinctJumpPaths(state.occupants, side, from)) {
      yield path ? { kind: 'jump', from, path } : null
    }
  }
}

export function applyMove(state: CheckersState, candidate: unknown): { ok: true, state: CheckersState } | { ok: false, reason: 'ended' | 'illegal' } {
  if (state.status !== 'playing') return { ok: false, reason: 'ended' }
  const move = verifiedMove(state, candidate)
  if (!move) return { ok: false, reason: 'illegal' }
  return { ok: true, state: resolvePasses(commitPlay(state, move)) }
}

export function replayFrom(start: CheckersState, events: CheckersEvent[]): CheckersState | null {
  let state = blank(start.occupants, start.turn, start.first)
  for (const event of events) {
    if (state.status !== 'playing' || event.side !== state.turn) return null
    if (event.type === 'play') {
      const move = verifiedMove(state, event.move)
      if (!move) return null
      state = commitPlay(state, move)
    } else if (hasLegalMove(state)) {
      return null
    } else {
      state = commitPass(state)
    }
  }
  return state
}

export function undoToPreviousPlay(start: CheckersState, current: CheckersState): CheckersState {
  const cut = lastPlayIndex(current.events)
  if (cut < 0) return current
  return replayFrom(start, current.events.slice(0, cut)) ?? current
}

function lastPlayIndex(events: CheckersEvent[]): number {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    if (events[index].type === 'play') return index
  }
  return -1
}

function blank(occupants: Occupants, turn: Side, first: Side): CheckersState {
  return {
    rules: CHECKERS_RULES_VERSION,
    occupants: { ...occupants },
    turn,
    first,
    status: 'playing',
    winner: null,
    reason: null,
    events: [],
    stall: 0,
    seen: { [positionKey(occupants, turn)]: 1 },
    passed: null,
    lastMove: null,
  }
}

function canFinish(side: Side, id: string): boolean {
  const region = hole(id).region
  return region === 'center' || region === homeRegion(side) || region === targetRegion(side)
}

function staysInCamp(side: Side, from: string, to: string): boolean {
  const goal = targetRegion(side)
  return hole(from).region !== goal || hole(to).region === goal
}

function* stepTargets(occupants: Occupants, side: Side, origin: string): Generator<string> {
  for (const to of stepsByOrigin.get(origin) ?? []) {
    if (!occupants[to] && staysInCamp(side, origin, to) && canFinish(side, to)) yield to
  }
}

function* jumpTargets(occupants: Occupants, side: Side, origin: string, from: string): Generator<string> {
  for (const { over, to } of jumpsByOrigin.get(from) ?? []) {
    if (over !== origin && occupants[over] && !occupants[to] && staysInCamp(side, from, to)) yield to
  }
}

function* jumpPaths(occupants: Occupants, side: Side, origin: string): Generator<string[]> {
  const visited = new Set([origin])
  function* visit(current: string, path: string[]): Generator<string[]> {
    for (const to of jumpTargets(occupants, side, origin, current)) {
      if (visited.has(to)) continue
      const nextPath = [...path, to]
      if (canFinish(side, to)) yield nextPath
      visited.add(to)
      yield* visit(to, nextPath)
      visited.delete(to)
    }
  }
  yield* visit(origin, [])
}

function* distinctJumpPaths(occupants: Occupants, side: Side, origin: string): Generator<string[] | null> {
  // The origin stays empty and the camp lock depends only on the current hole.
  // Visiting each reachable hole once gives the shortest path to each destination.
  const queued = [{ at: origin, path: [] as string[] }]
  const visited = new Set([origin])
  for (const { at, path } of queued) {
    yield null
    for (const to of jumpTargets(occupants, side, origin, at)) {
      if (visited.has(to)) continue
      visited.add(to)
      const nextPath = [...path, to]
      if (canFinish(side, to)) yield nextPath
      queued.push({ at: to, path: nextPath })
    }
  }
}

export function hasLegalMove(state: CheckersState): boolean {
  for (const move of iterateDistinctMoves(state)) {
    if (move) return true
  }
  return false
}

function verifiedMove(state: CheckersState, candidate: unknown): Move | null {
  if (!candidate || typeof candidate !== 'object') return null
  const { kind, from, to, path } = candidate as Record<string, unknown>
  if (typeof from !== 'string' || !isHole(from) || state.occupants[from] !== state.turn) return null
  if (kind === 'step' && typeof to === 'string') {
    return Array.from(stepTargets(state.occupants, state.turn, from)).includes(to) ? { kind, from, to } : null
  }
  if (kind !== 'jump' || !Array.isArray(path) || path.length === 0 || path.length >= HOLES.length) return null
  const visited = new Set([from])
  const landingHoles: string[] = []
  let current = from
  for (const target of path) {
    if (typeof target !== 'string' || visited.has(target)) return null
    if (!Array.from(jumpTargets(state.occupants, state.turn, from, current)).includes(target)) return null
    visited.add(target)
    landingHoles.push(target)
    current = target
  }
  return canFinish(state.turn, current) ? { kind, from, path: landingHoles } : null
}

function commitPlay(state: CheckersState, move: Move): CheckersState {
  const occupants = { ...state.occupants }
  delete occupants[move.from]
  occupants[moveEnd(move)] = state.turn
  return withEvent(state, occupants, { type: 'play', side: state.turn, move })
}

function commitPass(state: CheckersState): CheckersState {
  return withEvent(state, state.occupants, { type: 'pass', side: state.turn })
}

function withEvent(state: CheckersState, occupants: Occupants, event: CheckersEvent): CheckersState {
  const nextTurn = opponent(event.side)
  const beforeCoral = targetCount(state.occupants, 'coral')
  const beforeJade = targetCount(state.occupants, 'jade')
  const afterCoral = targetCount(occupants, 'coral')
  const afterJade = targetCount(occupants, 'jade')
  const stall = afterCoral > beforeCoral || afterJade > beforeJade ? 0 : state.stall + 1
  const key = positionKey(occupants, nextTurn)
  const seen = { ...state.seen, [key]: (state.seen[key] ?? 0) + 1 }
  const events = [...state.events, event]
  let status: CheckersState['status'] = 'playing'
  let winner: Side | null = null
  let reason: CheckersState['reason'] = null
  if (event.type === 'play' && targetCount(occupants, event.side) === PIECE_COUNT) {
    status = 'won'
    winner = event.side
    reason = 'camp'
  } else if (events.length >= 2 && events[events.length - 1].type === 'pass' && events[events.length - 2].type === 'pass') {
    status = 'draw'
    reason = 'double-pass'
  } else if (seen[key] >= 3) {
    status = 'draw'
    reason = 'repetition'
  } else if (stall >= STALL_LIMIT) {
    status = 'draw'
    reason = 'stall'
  }
  return {
    ...state,
    occupants,
    turn: status === 'playing' ? nextTurn : event.side,
    status,
    winner,
    reason,
    events,
    stall,
    seen,
    passed: event.type === 'pass' ? event.side : null,
    lastMove: event.type === 'play' ? event.move : state.lastMove,
  }
}

function resolvePasses(state: CheckersState): CheckersState {
  let next = state
  for (let guard = 0; guard < 2 && next.status === 'playing' && !hasLegalMove(next); guard += 1) {
    next = commitPass(next)
  }
  return next
}

function positionKey(occupants: Occupants, turn: Side): string {
  const cells = Object.entries(occupants)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([id, side]) => `${id}:${side}`)
    .join('|')
  return `${turn}|${cells}`
}
