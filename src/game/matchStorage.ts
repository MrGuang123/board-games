import { BOARD_SIZE } from '@/content/board'
import { replayMoves } from '@/game/replay'
import type { GameState, MatchConfig, Move } from '@/game/types'

export const MATCH_STORAGE_KEY = 'five-in-a-row:match'
const STORAGE_VERSION = 1
const RULES_VERSION = 'freestyle-v1'

export type MatchStorage = Pick<Storage, 'getItem' | 'setItem'>
export type MatchStorageIssue = 'invalid' | 'unavailable' | null

type MatchSnapshot = {
  game: GameState
  config: MatchConfig
  startedAt: number | null
  endedAt: number | null
}

export type FinishedMatch = MatchSnapshot & { endedAt: number }

type MatchArchive = {
  current: MatchSnapshot | null
  lastFinished: FinishedMatch | null
}

const EMPTY_ARCHIVE: MatchArchive = { current: null, lastFinished: null }

function objectValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function parseConfig(value: unknown): MatchConfig | null {
  const config = objectValue(value)
  if (config?.mode === 'pvp') return { mode: 'pvp' }
  if (config?.mode !== 'ai') return null
  const { level, human } = config
  if (level !== 'easy' && level !== 'medium' && level !== 'hard') return null
  if (human !== 'black' && human !== 'white') return null
  return { mode: 'ai', level, human }
}

function parseMoves(value: unknown): Move[] | null {
  if (!Array.isArray(value) || value.length > BOARD_SIZE * BOARD_SIZE) return null
  const moves: Move[] = []
  for (const raw of value) {
    const move = objectValue(raw)
    const point = objectValue(move?.point)
    if (!point || typeof point.x !== 'number' || typeof point.y !== 'number') return null
    if (move?.player !== 'black' && move?.player !== 'white') return null
    moves.push({ player: move.player, point: { x: point.x, y: point.y } })
  }
  return moves
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function parseSnapshot(value: unknown): MatchSnapshot | null {
  const snapshot = objectValue(value)
  if (!snapshot) return null
  const config = parseConfig(snapshot.config)
  const moves = parseMoves(snapshot.moves)
  if (!config || !moves) return null
  const game = replayMoves(moves)?.at(-1)
  if (!game) return null

  const { startedAt, endedAt } = snapshot
  if (moves.length === 0 ? startedAt !== null : !isTimestamp(startedAt)) return null
  if (game.status === 'playing' ? endedAt !== null : !isTimestamp(endedAt)) return null
  return {
    game,
    config,
    startedAt: isTimestamp(startedAt) ? startedAt : null,
    endedAt: isTimestamp(endedAt) ? endedAt : null,
  }
}

function parseArchive(raw: string): MatchArchive & { issue: MatchStorageIssue } {
  const archive = objectValue(JSON.parse(raw))
  if (archive?.version !== STORAGE_VERSION || archive.rules !== RULES_VERSION) {
    return { ...EMPTY_ARCHIVE, issue: 'invalid' }
  }
  const finished = parseSnapshot(archive.lastFinished)
  const lastFinished = finished && finished.endedAt !== null ? { ...finished, endedAt: finished.endedAt } : null
  const active = parseSnapshot(archive.current)
  const current = archive.current === 'lastFinished' ? lastFinished : active?.game.status === 'playing' ? active : null
  const invalid = (archive.current !== null && !current) || (archive.lastFinished !== null && !lastFinished)
  return { current, lastFinished, issue: invalid ? 'invalid' : null }
}

export function browserMatchStorage(): MatchStorage | null | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadMatch(storage: MatchStorage | null | undefined): MatchArchive & { issue: MatchStorageIssue } {
  if (!storage) return { ...EMPTY_ARCHIVE, issue: storage === null ? 'unavailable' : null }
  let raw: string | null
  try {
    raw = storage.getItem(MATCH_STORAGE_KEY)
  } catch {
    return { ...EMPTY_ARCHIVE, issue: 'unavailable' }
  }
  if (raw === null) return { ...EMPTY_ARCHIVE, issue: null }
  try {
    return parseArchive(raw)
  } catch {
    return { ...EMPTY_ARCHIVE, issue: 'invalid' }
  }
}

function savedSnapshot({ game, config, startedAt, endedAt }: MatchSnapshot) {
  return { moves: game.moves, config, startedAt, endedAt }
}

export function saveMatch(
  storage: MatchStorage | null | undefined,
  { current, lastFinished }: MatchArchive,
): MatchStorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(MATCH_STORAGE_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      rules: RULES_VERSION,
      current: current && (current.game.status === 'playing' ? savedSnapshot(current) : 'lastFinished'),
      lastFinished: lastFinished && savedSnapshot(lastFinished),
    }))
    return null
  } catch {
    return 'unavailable'
  }
}
