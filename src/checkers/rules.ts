import { hole, holesIn, isAdjacent, isHole, neighbor, DIRS } from '@/checkers/board'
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

export function applyMove(state: CheckersState, move: Move): { ok: true, state: CheckersState } | { ok: false, reason: 'ended' | 'illegal' } {
  if (state.status !== 'playing') return { ok: false, reason: 'ended' }
  if (!isLegal(state, move)) return { ok: false, reason: 'illegal' }
  return { ok: true, state: resolvePasses(commitPlay(state, move)) }
}

export function replayFrom(start: CheckersState, events: CheckersEvent[]): CheckersState | null {
  let state = blank(start.occupants, start.turn, start.first)
  for (const event of events) {
    if (state.status !== 'playing' || event.side !== state.turn) return null
    if (event.type === 'play') {
      if (!isLegal(state, event.move)) return null
      state = commitPlay(state, event.move)
    } else if (legalMoves(state).length !== 0) {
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

function canFinish(side: Side, id: string, locked: boolean): boolean {
  const region = hole(id).region
  if (locked) return region === targetRegion(side)
  return region === 'center' || region === homeRegion(side) || region === targetRegion(side)
}

function stepTargets(occupants: Occupants, side: Side, origin: string): string[] {
  const locked = hole(origin).region === targetRegion(side)
  const targets: string[] = []
  for (const dir of DIRS) {
    const next = neighbor(origin, dir)
    if (!next || occupants[next.id]) continue
    if (canFinish(side, next.id, locked)) targets.push(next.id)
  }
  return targets
}

function jumpPaths(occupants: Occupants, side: Side, origin: string): string[][] {
  const board = { ...occupants }
  delete board[origin]
  const found: string[][] = []
  const visit = (current: string, visited: Set<string>, path: string[], locked: boolean) => {
    for (const dir of DIRS) {
      const mid = neighbor(current, dir)
      const land = mid ? neighbor(mid.id, dir) : null
      if (!mid || !land || !board[mid.id] || board[land.id] || visited.has(land.id)) continue
      if (locked && hole(land.id).region !== targetRegion(side)) continue
      const nextLocked = locked || hole(land.id).region === targetRegion(side)
      const nextPath = [...path, land.id]
      if (canFinish(side, land.id, nextLocked)) found.push(nextPath)
      const nextVisited = new Set(visited)
      nextVisited.add(land.id)
      visit(land.id, nextVisited, nextPath, nextLocked)
    }
  }
  visit(origin, new Set([origin]), [], hole(origin).region === targetRegion(side))
  return found
}

function isLegal(state: CheckersState, move: Move): boolean {
  if (!isHole(move.from) || state.occupants[move.from] !== state.turn) return false
  if (move.kind === 'step') return isHole(move.to) && isAdjacent(move.from, move.to)
    && stepTargets(state.occupants, state.turn, move.from).includes(move.to)
  if (move.path.length === 0 || move.path.some((id) => !isHole(id))) return false
  return jumpPaths(state.occupants, state.turn, move.from).some((path) =>
    path.length === move.path.length && path.every((id, index) => id === move.path[index]))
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
  for (let guard = 0; guard < 2 && next.status === 'playing' && legalMoves(next).length === 0; guard += 1) {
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
