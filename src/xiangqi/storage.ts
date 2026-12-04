import { onBoard } from '@/xiangqi/board'
import { replay } from '@/xiangqi/rules'
import { XIANGQI_RULES_VERSION, type Move, type Square } from '@/xiangqi/types'

export const XIANGQI_MATCH_KEY = 'xiangqi:match'
const STORAGE_VERSION = 1

export type XiangqiStorage = Pick<Storage, 'getItem' | 'setItem'>
export type StorageIssue = 'invalid' | 'unavailable' | null

export type StoredGame = {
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
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(XIANGQI_MATCH_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      game: 'xiangqi',
      rules: XIANGQI_RULES_VERSION,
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
  if (archive?.version !== STORAGE_VERSION || archive.game !== 'xiangqi' || archive.rules !== XIANGQI_RULES_VERSION) {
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
  if (!data) return null
  const moves = parseMoves(data.moves)
  if (!moves) return null
  const replayed = replay(moves)
  if (!replayed) return null
  const { startedAt, endedAt } = data
  if (moves.length === 0 ? startedAt !== null : !isTime(startedAt)) return null
  if (replayed.status === 'playing' ? endedAt !== null : !isTime(endedAt)) return null
  return { moves, startedAt: isTime(startedAt) ? startedAt : null, endedAt: isTime(endedAt) ? endedAt : null }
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

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}
