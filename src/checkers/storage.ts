import { replayFrom, createGame } from '@/checkers/rules'
import { CHECKERS_RULES_VERSION, type CheckersEvent, type Move, type Side } from '@/checkers/types'

export const CHECKERS_MATCH_KEY = 'chinese-checkers:match'
const STORAGE_VERSION = 1

export type CheckersStorage = Pick<Storage, 'getItem' | 'setItem'>
export type StorageIssue = 'invalid' | 'unavailable' | null

export type StoredGame = {
  first: Side
  events: CheckersEvent[]
  startedAt: number | null
  endedAt: number | null
}

export type MatchArchive = {
  current: StoredGame | null
  lastFinished: StoredGame | null
}

const EMPTY: MatchArchive = { current: null, lastFinished: null }

export function browserStorage(): CheckersStorage | null | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadMatch(storage: CheckersStorage | null | undefined): MatchArchive & { issue: StorageIssue } {
  if (!storage) return { ...EMPTY, issue: storage === null ? 'unavailable' : null }
  let raw: string | null
  try {
    raw = storage.getItem(CHECKERS_MATCH_KEY)
  } catch {
    return { ...EMPTY, issue: 'unavailable' }
  }
  if (raw === null) return { ...EMPTY, issue: null }
  try {
    return parseArchive(raw)
  } catch {
    return { ...EMPTY, issue: 'invalid' }
  }
}

export function saveMatch(storage: CheckersStorage | null | undefined, archive: MatchArchive): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(CHECKERS_MATCH_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      game: 'chinese-checkers',
      rules: CHECKERS_RULES_VERSION,
      current: archive.current,
      lastFinished: archive.lastFinished,
    }))
    return null
  } catch {
    return 'unavailable'
  }
}

function parseArchive(raw: string): MatchArchive & { issue: StorageIssue } {
  const archive = object(JSON.parse(raw))
  if (archive?.version !== STORAGE_VERSION || archive.game !== 'chinese-checkers' || archive.rules !== CHECKERS_RULES_VERSION) {
    return { ...EMPTY, issue: 'invalid' }
  }
  const current = parseGame(archive.current)
  const lastFinished = parseGame(archive.lastFinished)
  const currentBad = archive.current != null && !current
  const finishedBad = archive.lastFinished != null && !lastFinished
  return {
    current: currentBad ? null : current,
    lastFinished: finishedBad ? null : lastFinished,
    issue: currentBad || finishedBad ? 'invalid' : null,
  }
}

function parseGame(value: unknown): StoredGame | null {
  if (value === null || value === undefined) return null
  const data = object(value)
  if (!data || (data.first !== 'coral' && data.first !== 'jade')) return null
  const events = parseEvents(data.events)
  if (!events) return null
  const replayed = replayFrom(createGame(data.first), events)
  if (!replayed) return null
  const { startedAt, endedAt } = data
  if (events.length === 0 ? startedAt !== null : !isTime(startedAt)) return null
  if (replayed.status === 'playing' ? endedAt !== null : !isTime(endedAt)) return null
  return { first: data.first, events, startedAt: isTime(startedAt) ? startedAt : null, endedAt: isTime(endedAt) ? endedAt : null }
}

function parseEvents(value: unknown): CheckersEvent[] | null {
  if (!Array.isArray(value) || value.length > 2000) return null
  const events: CheckersEvent[] = []
  for (const raw of value) {
    const event = object(raw)
    if (!event || (event.side !== 'coral' && event.side !== 'jade')) return null
    if (event.type === 'pass') {
      events.push({ type: 'pass', side: event.side })
      continue
    }
    if (event.type !== 'play') return null
    const move = parseMove(event.move)
    if (!move) return null
    events.push({ type: 'play', side: event.side, move })
  }
  return events
}

function parseMove(value: unknown): Move | null {
  const move = object(value)
  if (!move || typeof move.from !== 'string') return null
  if (move.kind === 'step' && typeof move.to === 'string') return { kind: 'step', from: move.from, to: move.to }
  if (move.kind === 'jump' && Array.isArray(move.path) && move.path.length > 0 && move.path.length <= 80
    && move.path.every((id) => typeof id === 'string')) {
    return { kind: 'jump', from: move.from, path: move.path }
  }
  return null
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}
