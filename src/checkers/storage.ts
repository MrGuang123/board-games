import { replayFrom, createGame, hasLegalMove } from '@/checkers/rules'
import { CHECKERS_LOCAL_MATCH, type CheckersAiLevel, type CheckersMatchConfig, type CheckersMatchPreferences } from '@/checkers/match'
import { CHECKERS_RULES_VERSION, type CheckersEvent, type Move, type Side } from '@/checkers/types'

export const CHECKERS_MATCH_KEY = 'chinese-checkers:match'
const MATCH_PREFERENCES_KEY = 'chinese-checkers:match-preferences'
const STORAGE_VERSION = 2
const DEFAULT_PREFERENCES: CheckersMatchPreferences = { mode: 'pvp', level: 'beginner', human: 'coral' }

export type CheckersStorage = Pick<Storage, 'getItem' | 'setItem'>
export type StorageIssue = 'invalid' | 'unavailable' | null

export type StoredGame = {
  config: CheckersMatchConfig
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
  return saveValue(storage, CHECKERS_MATCH_KEY, {
    version: STORAGE_VERSION,
    game: 'chinese-checkers',
    rules: CHECKERS_RULES_VERSION,
    current: archive.current,
    lastFinished: archive.lastFinished,
  })
}

export function loadMatchPreferences(storage: CheckersStorage | null | undefined): CheckersMatchPreferences {
  try {
    const raw = storage?.getItem(MATCH_PREFERENCES_KEY)
    const data = raw ? object(JSON.parse(raw)) : null
    if (data?.version !== 1) return DEFAULT_PREFERENCES
    return {
      mode: data.mode === 'ai' ? 'ai' : 'pvp',
      level: isAiLevel(data.level) ? data.level : DEFAULT_PREFERENCES.level,
      human: isSide(data.human) ? data.human : DEFAULT_PREFERENCES.human,
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

export function saveMatchPreferences(storage: CheckersStorage | null | undefined, preferences: CheckersMatchPreferences): void {
  saveValue(storage, MATCH_PREFERENCES_KEY, { version: 1, ...preferences })
}

function saveValue(storage: CheckersStorage | null | undefined, key: string, data: object): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(key, JSON.stringify(data))
    return null
  } catch {
    return 'unavailable'
  }
}

function parseArchive(raw: string): MatchArchive & { issue: StorageIssue } {
  const archive = object(JSON.parse(raw))
  if (!archive || archive.game !== 'chinese-checkers' || archive.rules !== CHECKERS_RULES_VERSION
    || (archive.version !== 1 && archive.version !== STORAGE_VERSION)) {
    return { ...EMPTY, issue: 'invalid' }
  }
  const legacy = archive.version === 1
  const current = parseGame(archive.current, legacy)
  const finished = parseGame(archive.lastFinished, legacy)
  const lastFinished = finished && finished.endedAt !== null ? finished : null
  const currentBad = archive.current != null && !current
  const finishedBad = archive.lastFinished != null && !lastFinished
  return {
    current,
    lastFinished,
    issue: currentBad || finishedBad ? 'invalid' : null,
  }
}

function parseGame(value: unknown, legacy: boolean): StoredGame | null {
  const data = object(value)
  if (!data || !isSide(data.first)) return null
  const config = legacy ? CHECKERS_LOCAL_MATCH : parseMatchConfig(data.config)
  const events = parseEvents(data.events)
  if (!events || !config) return null
  const replayed = replayFrom(createGame(data.first), events)
  if (!replayed) return null
  const { startedAt, endedAt } = data
  if (events.length === 0 ? startedAt !== null : !isTime(startedAt)) return null
  if (replayed.status === 'playing' ? endedAt !== null || !hasLegalMove(replayed) : !isTime(endedAt)) return null
  return { config, first: data.first, events, startedAt: isTime(startedAt) ? startedAt : null, endedAt: isTime(endedAt) ? endedAt : null }
}

function parseMatchConfig(value: unknown): CheckersMatchConfig | null {
  const data = object(value)
  if (data?.mode === 'pvp') return CHECKERS_LOCAL_MATCH
  if (data?.mode !== 'ai' || !isAiLevel(data.level) || !isSide(data.human)) return null
  return { mode: 'ai', level: data.level, human: data.human }
}

function parseEvents(value: unknown): CheckersEvent[] | null {
  if (!Array.isArray(value) || value.length > 2000) return null
  const events: CheckersEvent[] = []
  for (const raw of value) {
    const event = object(raw)
    if (!event || !isSide(event.side)) return null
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

function isSide(value: unknown): value is Side {
  return value === 'coral' || value === 'jade'
}

function isAiLevel(value: unknown): value is CheckersAiLevel {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced'
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}
