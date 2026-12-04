import { isAdjacent } from '@/checkers/board'
import { legalMoves, sameMove } from '@/checkers/rules'
import type { CheckersState, Move } from '@/checkers/types'

export type Selection = {
  from: string | null
  path: string[]
  message: string | null
}

export type Choice = { to: string, kind: 'step' | 'jump', finishes: boolean }

export const emptySelection: Selection = { from: null, path: [], message: null }

export function choices(state: CheckersState, selection: Selection): Choice[] {
  if (state.status !== 'playing' || !selection.from) return []
  const moves = legalMoves(state).filter((move) => move.from === selection.from)
  if (selection.path.length === 0) return firstChoices(moves)
  if (isAdjacent(selection.from, selection.path[0])) return []
  return nextJumps(moves, selection.path)
}

export function previewMove(state: CheckersState, selection: Selection): Move | null {
  if (!selection.from || selection.path.length === 0 || state.status !== 'playing') return null
  const moves = legalMoves(state).filter((move) => move.from === selection.from)
  const candidate: Move = isAdjacent(selection.from, selection.path[0])
    ? { kind: 'step', from: selection.from, to: selection.path[0] }
    : { kind: 'jump', from: selection.from, path: selection.path }
  if (candidate.kind === 'step' && selection.path.length !== 1) return null
  return moves.find((move) => sameMove(move, candidate)) ?? null
}

export type HoleResult = { selection: Selection, move: Move | null }

export function pressHole(state: CheckersState, selection: Selection, holeId: string, confirm: boolean): HoleResult {
  if (state.status !== 'playing') return { selection: { ...emptySelection, message: '这局已经结束。' }, move: null }
  const owner = state.occupants[holeId]
  if (owner === state.turn) {
    if (selection.from === holeId) return { selection: emptySelection, move: null }
    return { selection: { from: holeId, path: [], message: null }, move: null }
  }
  if (owner) return { selection: { ...selection, message: '这是对方的棋子。' }, move: null }
  if (!selection.from) return { selection: { ...emptySelection, message: '先选自己的一颗棋子。' }, move: null }
  if (selection.path.at(-1) === holeId) {
    const ready = previewMove(state, selection)
    if (ready) return { selection: emptySelection, move: ready }
    return { selection: { ...selection, message: '还要再跳一步。' }, move: null }
  }
  const extended = extendPath(state, selection, holeId)
  if (extended) return commitOrPreview(state, extended, confirm)
  const switched = extendPath(state, { from: selection.from, path: [], message: null }, holeId)
  if (switched && selection.path.length > 0) return commitOrPreview(state, switched, confirm)
  return { selection: { ...selection, message: '这一步不能走到这里。' }, move: null }
}

function extendPath(state: CheckersState, selection: Selection, holeId: string): Selection | null {
  if (!selection.from) return null
  const choice = choices(state, selection).find((item) => item.to === holeId)
  if (!choice) return null
  return {
    from: selection.from,
    path: [...selection.path, holeId],
    message: choice.finishes ? null : '还要再跳一步。',
  }
}

function commitOrPreview(state: CheckersState, selection: Selection, confirm: boolean): HoleResult {
  const ready = previewMove(state, selection)
  if (!confirm && ready) return { selection: emptySelection, move: ready }
  return { selection, move: null }
}

export function selectHole(state: CheckersState, selection: Selection, holeId: string): Selection {
  if (state.status !== 'playing') return { ...emptySelection, message: '这局已经结束。' }
  const owner = state.occupants[holeId]
  if (owner === state.turn) return { from: holeId, path: [], message: null }
  if (owner) return { ...selection, message: '这是对方的棋子。' }
  if (!selection.from) return { ...emptySelection, message: '先选自己的一颗棋子。' }
  const choice = choices(state, selection).find((item) => item.to === holeId)
  if (!choice) return { ...selection, message: '这一步不能走到这里。' }
  return {
    from: selection.from,
    path: [...selection.path, holeId],
    message: choice.finishes ? null : '还要再跳一步。',
  }
}

export function retreatHop(selection: Selection): Selection {
  if (selection.path.length === 0) return selection
  return { from: selection.from, path: selection.path.slice(0, -1), message: null }
}

function firstChoices(moves: Move[]): Choice[] {
  const map = new Map<string, Choice>()
  for (const move of moves) {
    if (move.kind === 'step') {
      map.set(move.to, { to: move.to, kind: 'step', finishes: true })
      continue
    }
    const to = move.path[0]
    const finishes = move.path.length === 1
    const previous = map.get(to)
    if (!previous) map.set(to, { to, kind: 'jump', finishes })
    else if (finishes) previous.finishes = true
  }
  return [...map.values()]
}

function nextJumps(moves: Move[], path: string[]): Choice[] {
  const map = new Map<string, Choice>()
  for (const move of moves) {
    if (move.kind !== 'jump' || move.path.length <= path.length) continue
    if (path.some((id, index) => move.path[index] !== id)) continue
    const to = move.path[path.length]
    const finishes = move.path.length === path.length + 1
    const previous = map.get(to)
    if (!previous) map.set(to, { to, kind: 'jump', finishes })
    else if (finishes) previous.finishes = true
  }
  return [...map.values()]
}
