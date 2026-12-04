import { XIANGQI_LESSONS } from '@/content/xiangqi/lessons'
import { onBoard } from '@/xiangqi/board'
import { restoreLesson } from '@/xiangqi/study'
import type { Move, Square } from '@/xiangqi/types'
import type { StorageIssue, XiangqiStorage } from '@/xiangqi/storage'

export const XIANGQI_LEARN_KEY = 'xiangqi:learn'

export type LessonCursor = {
  lessonId: string
  sceneIndex: number
  moves: Move[]
  hintLevel: 0 | 1 | 2
}

export type LearnArchive = {
  watched: string[]
  solved: string[]
  completedLessonIds: string[]
  cursor: LessonCursor | null
  cursorIssue: boolean
}

const LESSONS = new Map(XIANGQI_LESSONS.map((lesson) => [lesson.id, lesson]))

export function emptyLearn(): LearnArchive {
  return { watched: [], solved: [], completedLessonIds: [], cursor: null, cursorIssue: false }
}

export function loadLearn(storage: XiangqiStorage | null | undefined): LearnArchive & { issue: StorageIssue } {
  if (!storage) return { ...emptyLearn(), issue: storage === null ? 'unavailable' : null }
  try {
    const raw = storage.getItem(XIANGQI_LEARN_KEY)
    if (raw === null) return { ...emptyLearn(), issue: null }
    return { ...parseLearn(raw), issue: null }
  } catch {
    return { ...emptyLearn(), issue: 'unavailable' }
  }
}

export function saveLearn(storage: XiangqiStorage | null | undefined, archive: LearnArchive): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(XIANGQI_LEARN_KEY, JSON.stringify({
      version: 1,
      watched: archive.watched,
      solved: archive.solved,
      completedLessonIds: archive.completedLessonIds,
      cursor: archive.cursor,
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
  if (data?.version !== 1) return { ...emptyLearn(), cursorIssue: true }
  const watched = strings(data.watched).filter(knownScene)
  const solved = strings(data.solved).filter(knownScene)
  const completedLessonIds = strings(data.completedLessonIds).filter((id) => LESSONS.has(id))
  const cursor = parseCursor(data.cursor)
  return {
    watched,
    solved,
    completedLessonIds,
    cursor: cursor === 'bad' ? null : cursor,
    cursorIssue: cursor === 'bad',
  }
}

function parseCursor(value: unknown): LessonCursor | null | 'bad' {
  if (value === null || value === undefined) return null
  const data = object(value)
  if (!data || typeof data.lessonId !== 'string') return 'bad'
  const lesson = LESSONS.get(data.lessonId)
  if (!lesson || !Number.isInteger(data.sceneIndex)) return 'bad'
  const sceneIndex = data.sceneIndex as number
  const scene = lesson.scenes[sceneIndex]
  if (!scene) return 'bad'
  const moves = parseMoves(data.moves)
  if (!moves || (scene.role === 'watch' && moves.length > 0)) return 'bad'
  if (scene.role === 'play' && !restoreLesson(scene, moves)) return 'bad'
  const hintLevel = data.hintLevel === 1 || data.hintLevel === 2 ? data.hintLevel : 0
  return { lessonId: lesson.id, sceneIndex, moves, hintLevel }
}

function parseMoves(value: unknown): Move[] | null {
  if (!Array.isArray(value) || value.length > 40) return null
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

function knownScene(key: string): boolean {
  const [lessonId, sceneId] = key.split('/')
  const lesson = LESSONS.get(lessonId ?? '')
  return Boolean(lesson?.scenes.some((scene) => scene.id === sceneId))
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}
