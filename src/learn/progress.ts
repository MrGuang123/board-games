import type { LearnActivity, LearnCheckpoint, LearnProgress } from '@/learn/types'

export const LEARN_STORAGE_KEY = 'five-in-a-row:learn'

export function emptyProgress(): LearnProgress {
  return {
    version: 2, completedLessonIds: [], independentLessonIds: [], completedRecordIds: [],
    watchedRecordIds: [], followedRecordIds: [], recent: null, checkpoints: {},
  }
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function activity(value: unknown): LearnActivity | null {
  const data = object(value)
  if (!data || typeof data.id !== 'string' || !/^[\w-]+$/.test(data.id)) return null
  if (data.mode !== 'practice' && data.mode !== 'watch' && data.mode !== 'follow') return null
  return { id: data.id, mode: data.mode }
}

function parseCheckpoint(value: unknown): LearnCheckpoint | null {
  const data = object(value)
  if (!data || typeof data.contentVersion !== 'number' || typeof data.sceneId !== 'string') return null
  if (typeof data.stepIndex !== 'number' || !Number.isInteger(data.stepIndex) || data.stepIndex < 0) return null
  if (typeof data.cursor !== 'number' || !Number.isInteger(data.cursor) || data.cursor < 0) return null
  if (!isStringList(data.moves) || data.moves.length > 225 || !data.moves.every((move) => /^[A-O](?:[1-9]|1[0-5])$/.test(move))) return null
  const phase = data.phase
  if (phase !== 'student' && phase !== 'correct' && phase !== 'white' && phase !== 'demo' && phase !== 'done') return null
  return {
    contentVersion: data.contentVersion, sceneId: data.sceneId, stepIndex: data.stepIndex, phase, cursor: data.cursor,
    moves: data.moves, independent: data.independent === true, usedHint: data.usedHint === true,
  }
}

export function checkpointKey({ mode, id }: LearnActivity): string {
  return `${mode}:${id}`
}

export function parseProgress(value: unknown): LearnProgress {
  const data = object(value)
  if (data?.version !== 1 && data?.version !== 2) return emptyProgress()
  if (!isStringList(data.completedLessonIds) || !isStringList(data.completedRecordIds)) return emptyProgress()
  const progress = {
    ...emptyProgress(),
    completedLessonIds: unique(data.completedLessonIds),
    completedRecordIds: unique(data.completedRecordIds),
  }
  if (data.version === 1) return progress

  const checkpoints: LearnProgress['checkpoints'] = {}
  for (const [key, value] of Object.entries(object(data.checkpoints) ?? {})) {
    if (!/^(practice|watch|follow):[\w-]+$/.test(key)) continue
    const parsed = parseCheckpoint(value)
    if (parsed) checkpoints[key] = parsed
  }
  return {
    ...progress,
    independentLessonIds: isStringList(data.independentLessonIds) ? unique(data.independentLessonIds) : [],
    watchedRecordIds: isStringList(data.watchedRecordIds) ? unique(data.watchedRecordIds) : [],
    followedRecordIds: isStringList(data.followedRecordIds) ? unique(data.followedRecordIds) : [],
    recent: activity(data.recent),
    checkpoints,
  }
}

export function parseStored(raw: string | null): LearnProgress {
  if (!raw) return emptyProgress()
  try {
    return parseProgress(JSON.parse(raw) as unknown)
  } catch {
    return emptyProgress()
  }
}

type StorageLike = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function browserStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadProgress(storage: StorageLike | null = browserStorage()): LearnProgress {
  if (!storage) return emptyProgress()
  try {
    return parseStored(storage.getItem(LEARN_STORAGE_KEY))
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress: LearnProgress, storage: StorageLike | null = browserStorage()): void {
  if (!storage) return
  try {
    storage.setItem(LEARN_STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // 存储不可用时保持内存中的进度，不打断学棋
  }
}

export function markComplete(progress: LearnProgress, activity: LearnActivity, independent: boolean): LearnProgress {
  const key = activity.mode === 'practice' ? 'completedLessonIds'
    : activity.mode === 'watch' ? 'watchedRecordIds' : 'followedRecordIds'
  const { id } = activity
  const completed = progress[key].includes(id) ? progress[key] : [...progress[key], id]
  const mastered = activity.mode === 'practice' && independent && !progress.independentLessonIds.includes(id)
    ? [...progress.independentLessonIds, id] : progress.independentLessonIds
  return { ...progress, [key]: completed, independentLessonIds: mastered }
}
