import { onBoard } from '@/xiangqi/board'
import { XIANGQI_AI_LEVEL_LABELS, XIANGQI_LOCAL_MATCH, type XiangqiAiLevel, type XiangqiMatchConfig, type XiangqiMatchPreferences } from '@/xiangqi/match'
import { replay } from '@/xiangqi/rules'
import { XIANGQI_RULES_VERSION, type Move, type Side, type Square } from '@/xiangqi/types'

export const XIANGQI_MATCH_KEY = 'xiangqi:match'
const MATCH_PREFERENCES_KEY = 'xiangqi:match-preferences'
const STORAGE_VERSION = 2
const DEFAULT_PREFERENCES: XiangqiMatchPreferences = { mode: 'pvp', level: 'beginner', human: 'red' }

export type XiangqiStorage = Pick<Storage, 'getItem' | 'setItem'>
export type StorageIssue = 'invalid' | 'unavailable' | null

export type StoredGame = {
  config: XiangqiMatchConfig
  moves: Move[]
  startedAt: number | null
  endedAt: number | null
}

export type MatchArchive = {
  current: StoredGame | null
  lastFinished: StoredGame | null
}

const EMPTY: MatchArchive = { current: null, lastFinished: null }

export function browserStorage(): XiangqiStorage | null | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadMatch(storage: XiangqiStorage | null | undefined): MatchArchive & { issue: StorageIssue } {
  if (!storage) return { ...EMPTY, issue: storage === null ? 'unavailable' : null }
  let raw: string | null
  try {
    raw = storage.getItem(XIANGQI_MATCH_KEY)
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

export function saveMatch(storage: XiangqiStorage | null | undefined, archive: MatchArchive): StorageIssue {
  return saveValue(storage, XIANGQI_MATCH_KEY, {
    version: STORAGE_VERSION,
    game: 'xiangqi',
    rules: XIANGQI_RULES_VERSION,
    current: archive.current,
    lastFinished: archive.lastFinished,
  })
}

export function loadMatchPreferences(storage: XiangqiStorage | null | undefined): XiangqiMatchPreferences {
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

export function saveMatchPreferences(storage: XiangqiStorage | null | undefined, preferences: XiangqiMatchPreferences): void {
  saveValue(storage, MATCH_PREFERENCES_KEY, { version: 1, ...preferences })
}

function saveValue(storage: XiangqiStorage | null | undefined, key: string, value: object): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(key, JSON.stringify(value))
    return null
  } catch {
    return 'unavailable'
  }
}

function parseArchive(raw: string): MatchArchive & { issue: StorageIssue } {
  const archive = object(JSON.parse(raw))
  if (!archive || archive.game !== 'xiangqi' || archive.rules !== XIANGQI_RULES_VERSION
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
  if (!data) return null
  const config = legacy ? XIANGQI_LOCAL_MATCH : parseMatchConfig(data.config)
  const moves = parseMoves(data.moves)
  if (!moves || !config) return null
  const replayed = replay(moves)
  if (!replayed) return null
  const { startedAt, endedAt } = data
  if (moves.length === 0 ? startedAt !== null : !isTime(startedAt)) return null
  if (replayed.status === 'playing' ? endedAt !== null : !isTime(endedAt)) return null
  return { config, moves, startedAt: isTime(startedAt) ? startedAt : null, endedAt: isTime(endedAt) ? endedAt : null }
}

function parseMatchConfig(value: unknown): XiangqiMatchConfig | null {
  const data = object(value)
  if (data?.mode === 'pvp') return XIANGQI_LOCAL_MATCH
  if (data?.mode !== 'ai' || !isAiLevel(data.level) || !isSide(data.human)) return null
  return { mode: 'ai', level: data.level, human: data.human }
}

function parseMoves(value: unknown): Move[] | null {
  if (!Array.isArray(value) || value.length > 2000) return null
  const moves: Move[] = []
  for (const raw of value) {
    const move = object(raw)
    const from = move ? parseSquare(move.from) : null
    const to = move ? parseSquare(move.to) : null
    if (!from || !to) return null
    moves.push({ from, to })
  }
  return moves
}

function parseSquare(value: unknown): Square | null {
  const square = object(value)
  if (!square || !Number.isInteger(square.file) || !Number.isInteger(square.rank)) return null
  const file = square.file as number
  const rank = square.rank as number
  return onBoard(file, rank) ? { file, rank } : null
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function isSide(value: unknown): value is Side {
  return value === 'red' || value === 'black'
}

function isAiLevel(value: unknown): value is XiangqiAiLevel {
  return typeof value === 'string' && Object.hasOwn(XIANGQI_AI_LEVEL_LABELS, value)
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}
