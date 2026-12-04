import { hole } from '@/checkers/board'
import { applyMove, createGame, createPosition, moveEnd, playCount, replayFrom, sameMove } from '@/checkers/rules'
import type { CheckersEvent, CheckersState, Move, PieceSetup, PlayEvent, Side } from '@/checkers/types'

export type SceneBase = {
  id: string
  prompt: string
  pieces: PieceSetup[]
  turn: Side
  success: string
}

export type WatchScene = SceneBase & { role: 'watch', demo: Move }
export type PlayScene = SceneBase & {
  role: 'play'
  hint?: { piece: string, direction: string, target: string }
  accept: (move: Move, before: CheckersState) => boolean
  complete?: (after: CheckersState) => boolean
}
export type LessonScene = WatchScene | PlayScene

export type CheckersLesson = {
  id: string
  title: string
  summary: string
  scenes: LessonScene[]
}

export type RecordMove = { move: Move, text: string }
export type CheckersRecord = {
  id: string
  title: string
  summary: string
  pieces: PieceSetup[]
  first: Side
  moves: RecordMove[]
  result: string
}

export function restorePieces(pieces: PieceSetup[], turn: Side, first: Side, events: CheckersEvent[]): CheckersState | null {
  const base = createPosition(pieces, turn, { resolve: false, first })
  if (events.length === 0) return createPosition(pieces, turn, { first })
  return replayFrom(base, events)
}

export function lessonSceneCleared(scene: LessonScene, events: CheckersEvent[]): boolean {
  if (scene.role !== 'play' || events.length === 0) return false
  const state = restorePieces(scene.pieces, scene.turn, scene.turn, events)
  if (!state) return false
  return scene.complete ? scene.complete(state) : playCount(state.events) > 0
}

export function tryLesson(scene: PlayScene, events: CheckersEvent[], move: Move) {
  const state = restorePieces(scene.pieces, scene.turn, scene.turn, events)
  if (!state || state.status !== 'playing') return { ok: false as const, message: '这课现在不能走。' }
  const applied = applyMove(state, move)
  if (!applied.ok) return { ok: false as const, message: '这个孔现在走不到。' }
  if (!scene.accept(move, state)) return { ok: false as const, message: '这一步可以走，但这课要练别的。' }
  return {
    ok: true as const,
    events: applied.state.events,
    done: scene.complete ? scene.complete(applied.state) : true,
    state: applied.state,
  }
}

export function tryFollow(record: CheckersRecord, events: CheckersEvent[], move: Move) {
  const state = restorePieces(record.pieces, record.first, record.first, events)
  if (!state || state.status === 'draw') return { ok: false as const, message: '这盘棋谱现在不能跟。' }
  const index = playCount(state.events)
  const expected = record.moves[index]
  if (!expected || state.status !== 'playing') return { ok: false as const, message: '这盘已经走完了。' }
  if (!sameMove(expected.move, move)) return { ok: false as const, message: '这盘棋谱的下一步不是这一步。' }
  const applied = applyMove(state, move)
  if (!applied.ok) return { ok: false as const, message: '这一步和棋谱对不上。' }
  return {
    ok: true as const,
    events: applied.state.events,
    done: index + 1 >= record.moves.length,
    state: applied.state,
  }
}

export function viewRecord(record: CheckersRecord, appliedCount: number, hop: number | null) {
  const count = Math.max(0, Math.min(appliedCount, record.moves.length))
  const current = count > 0 ? record.moves[count - 1] : null
  const partial = hop !== null && current?.move.kind === 'jump'
  const prior = partial ? count - 1 : count
  let state = createPosition(record.pieces, record.first, { resolve: false, first: record.first })
  for (const step of record.moves.slice(0, prior)) {
    const applied = applyMove(state, step.move)
    if (!applied.ok) throw new Error(record.id)
    state = applied.state
  }
  if (!partial || !current || current.move.kind !== 'jump') {
    const route = !current ? [] : current.move.kind === 'jump'
      ? [current.move.from, ...current.move.path]
      : [current.move.from, current.move.to]
    return {
      occupants: state.occupants,
      turn: state.turn,
      text: current?.text ?? record.summary,
      route,
      status: state.status,
      winner: state.winner,
    }
  }
  const occupants = { ...state.occupants }
  delete occupants[current.move.from]
  const shown = hop <= 0 ? current.move.from : current.move.path[Math.min(hop, current.move.path.length) - 1]
  occupants[shown] = state.turn
  return {
    occupants,
    turn: state.turn,
    text: current.text,
    route: [current.move.from, ...current.move.path.slice(0, Math.max(0, hop))],
    status: 'playing' as const,
    winner: null,
  }
}

export function viewMatch(first: Side, events: CheckersEvent[], playIndex: number, hop: number | null) {
  const plays = events.filter((event): event is PlayEvent => event.type === 'play')
  const count = Math.max(0, Math.min(playIndex, plays.length))
  const current = count > 0 ? plays[count - 1] : null
  const partial = hop !== null && current?.move.kind === 'jump'
  const state = replayFrom(createGame(first), takePlays(events, partial ? count - 1 : count))
  if (!state) return null
  if (!partial || !current || current.move.kind !== 'jump') {
    const route = !current ? [] : current.move.kind === 'jump' ? [current.move.from, ...current.move.path] : [current.move.from, moveEnd(current.move)]
    return { state, route }
  }
  const occupants = { ...state.occupants }
  delete occupants[current.move.from]
  const shown = hop <= 0 ? current.move.from : current.move.path[Math.min(hop, current.move.path.length) - 1]
  occupants[shown] = state.turn
  return {
    state: { ...state, occupants, status: 'playing', winner: null, reason: null },
    route: [current.move.from, ...current.move.path.slice(0, Math.max(0, hop))],
  }
}

function takePlays(events: CheckersEvent[], playsNeeded: number): CheckersEvent[] {
  if (playsNeeded <= 0) return []
  let plays = 0
  const prefix: CheckersEvent[] = []
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index]
    if (event.type === 'play' && plays >= playsNeeded) break
    prefix.push(event)
    if (event.type !== 'play') continue
    plays += 1
    if (plays < playsNeeded) continue
    while (events[index + 1]?.type === 'pass') {
      index += 1
      prefix.push(events[index])
    }
    break
  }
  return prefix
}

export function coralInTarget(state: CheckersState): boolean {
  const pieces = Object.entries(state.occupants).filter(([, side]) => side === 'coral')
  return pieces.length > 0 && pieces.every(([id]) => hole(id).region === 'north')
}
