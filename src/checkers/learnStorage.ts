import { CHECKERS_LESSONS } from '@/content/checkers/lessons'
import { CHECKERS_RECORDS } from '@/content/checkers/records'
import { restorePieces } from '@/checkers/study'
import type { CheckersEvent, Move, Side } from '@/checkers/types'
import type { CheckersStorage, StorageIssue } from '@/checkers/storage'

export const CHECKERS_LEARN_KEY = 'chinese-checkers:learn'

export type LessonCursor = {
  lessonId: string
  sceneIndex: number
  events: CheckersEvent[]
  hintLevel: 0 | 1 | 2
}

export type RecordProgress = {
  watch: number
  follow: number
  watched: boolean
  followed: boolean
}

export type LearnArchive = {
  completedLessonIds: string[]
  cursor: LessonCursor | null
  records: Record<string, RecordProgress>
  cursorIssue: boolean
}

const LESSON_IDS = new Set(CHECKERS_LESSONS.map((lesson) => lesson.id))
const RECORD_IDS = new Set(CHECKERS_RECORDS.map((record) => record.id))

export function emptyLearn(): LearnArchive {
  return { completedLessonIds: [], cursor: null, records: {}, cursorIssue: false }
}

export function loadLearn(storage: CheckersStorage | null | undefined): LearnArchive & { issue: StorageIssue } {
  if (!storage) return { ...emptyLearn(), issue: storage === null ? 'unavailable' : null }
  try {
    const raw = storage.getItem(CHECKERS_LEARN_KEY)
    if (raw === null) return { ...emptyLearn(), issue: null }
    return { ...parseLearn(raw), issue: null }
  } catch {
    return { ...emptyLearn(), issue: 'unavailable' }
  }
}

export function saveLearn(storage: CheckersStorage | null | undefined, archive: LearnArchive): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(CHECKERS_LEARN_KEY, JSON.stringify({
      version: 1,
      completedLessonIds: archive.completedLessonIds,
      cursor: archive.cursor,
      records: archive.records,
    }))
    return null
  } catch {
    return 'unavailable'
  }
}

function parseLearn(raw: string): LearnArchive {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ...emptyLearn(), cursorIssue: true }
  }
  const data = object(parsed)
  if (data?.version !== 1 || !Array.isArray(data.completedLessonIds)) return { ...emptyLearn(), cursorIssue: true }
  const completedLessonIds = data.completedLessonIds.filter((id): id is string => typeof id === 'string' && LESSON_IDS.has(id))
  const records: LearnArchive['records'] = {}
  const rawRecords = object(data.records) ?? {}
  for (const id of Object.keys(rawRecords)) {
    if (!RECORD_IDS.has(id)) continue
    const item = object(rawRecords[id])
    if (!item) continue
    records[id] = {
      watch: numberIn(item.watch, 0, 40),
      follow: numberIn(item.follow, 0, 40),
      watched: item.watched === true,
      followed: item.followed === true,
    }
  }
  const cursor = parseCursor(data.cursor)
  return { completedLessonIds, cursor: cursor.cursor, records, cursorIssue: cursor.issue }
}

function parseCursor(value: unknown): { cursor: LessonCursor | null, issue: boolean } {
  if (value === null || value === undefined) return { cursor: null, issue: false }
  const data = object(value)
  if (!data || typeof data.lessonId !== 'string' || !LESSON_IDS.has(data.lessonId)) return { cursor: null, issue: true }
  const lesson = CHECKERS_LESSONS.find((item) => item.id === data.lessonId)
  if (!lesson || !Number.isInteger(data.sceneIndex) || typeof data.sceneIndex !== 'number') return { cursor: null, issue: true }
  if (data.sceneIndex < 0 || data.sceneIndex >= lesson.scenes.length) return { cursor: null, issue: true }
  if (data.hintLevel !== 0 && data.hintLevel !== 1 && data.hintLevel !== 2) return { cursor: null, issue: true }
  const events = parseEvents(data.events)
  if (!events) return { cursor: null, issue: true }
  const scene = lesson.scenes[data.sceneIndex]
  if (scene.role === 'play' && !restorePieces(scene.pieces, scene.turn, scene.turn, events)) return { cursor: null, issue: true }
  if (scene.role === 'watch' && events.length > 0) return { cursor: null, issue: true }
  return { cursor: { lessonId: data.lessonId, sceneIndex: data.sceneIndex, events, hintLevel: data.hintLevel }, issue: false }
}

function parseEvents(value: unknown): CheckersEvent[] | null {
  if (!Array.isArray(value) || value.length > 40) return null
  const events: CheckersEvent[] = []
  for (const raw of value) {
    const event = object(raw)
    if (!event || (event.side !== 'coral' && event.side !== 'jade')) return null
    if (event.type === 'pass') {
      events.push({ type: 'pass', side: event.side })
      continue
    }
    const move = parseMove(event.move)
    if (event.type !== 'play' || !move) return null
    events.push({ type: 'play', side: event.side as Side, move })
  }
  return events
}

function parseMove(value: unknown): Move | null {
  const move = object(value)
  if (!move || typeof move.from !== 'string') return null
  if (move.kind === 'step' && typeof move.to === 'string') return { kind: 'step', from: move.from, to: move.to }
  if (move.kind === 'jump' && Array.isArray(move.path) && move.path.every((id) => typeof id === 'string')) {
    return { kind: 'jump', from: move.from, path: move.path }
  }
  return null
}

function numberIn(value: unknown, min: number, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : min
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}
