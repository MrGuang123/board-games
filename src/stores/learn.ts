import { create } from 'zustand'
import { lessonById, recordById, sceneById } from '@/content/learn'
import type { Point } from '@/game/types'
import { restoreCheckpoint, toCheckpoint } from '@/learn/checkpoint'
import { isFinished, placeStudent, proceed, requestHint, restartSession, startFollow, startPractice, startWatch, stepBack, type LearnMode, type LearnSession } from '@/learn/session'
import { checkpointKey, loadProgress, markComplete, saveProgress } from '@/learn/progress'
import type { LearnProgress } from '@/learn/types'

export type { LearnProgress }

type LearnStore = {
  progress: LearnProgress
  session: LearnSession | null
  boardRevision: number
  openLesson: (id: string) => void
  openRecord: (id: string, mode?: Extract<LearnMode, 'watch' | 'follow'>) => void
  setRecordMode: (mode: Extract<LearnMode, 'watch' | 'follow'>) => void
  place: (point: Point) => 'correct' | 'wrong' | 'occupied' | 'ignored'
  hint: () => void
  proceed: () => void
  back: () => void
  restart: () => void
}

function activityOf(session: LearnSession) {
  return { mode: session.mode, id: session.recordId ?? session.lessonId }
}

export const useLearn = create<LearnStore>((set, get) => {
  const commit = (session: LearnSession, resetBoard = false) => {
    const lesson = lessonById(session.lessonId)
    if (!lesson) return
    const recent = activityOf(session)
    const progress = get().progress
    const completed = isFinished(session, lesson) ? markComplete(progress, recent, session.independent) : progress
    const checkpoint = toCheckpoint(session, lesson)
    const next = {
      ...completed, recent, checkpoints: { ...completed.checkpoints, [checkpointKey(recent)]: checkpoint },
    }
    saveProgress(next)
    set((state) => ({ session, progress: next, boardRevision: state.boardRevision + Number(resetBoard) }))
  }

  const open = (start: LearnSession) => {
    const lesson = lessonById(start.lessonId)
    if (!lesson) return
    const checkpoint = get().progress.checkpoints[checkpointKey(activityOf(start))]
    commit(restoreCheckpoint(start, lesson, checkpoint), true)
  }

  const openRecord: LearnStore['openRecord'] = (id, mode) => {
    const record = recordById(id)
    const lesson = record ? lessonById(record.lessonId) : undefined
    const scene = lesson && record ? sceneById(lesson, record.sceneId) : undefined
    if (!record || !lesson || !scene) return
    const recent = get().progress.recent
    const selected = mode ?? (recent?.id === id && recent.mode === 'follow' ? 'follow' : 'watch')
    open(selected === 'follow' ? startFollow(lesson, scene, record) : startWatch(lesson, scene, record))
  }

  return {
    progress: loadProgress(),
    session: null,
    boardRevision: 0,
    openLesson: (id) => {
      const lesson = lessonById(id)
      if (!lesson) return
      open(startPractice(lesson))
    },
    openRecord,
    setRecordMode: (mode) => {
      const current = get().session
      if (!current?.recordId || current.mode === mode) return
      openRecord(current.recordId, mode)
    },
    hint: () => {
      const current = get().session
      const lesson = current ? lessonById(current.lessonId) : undefined
      if (current && lesson) commit(requestHint(current, lesson))
    },
    place: (point) => {
      const current = get().session
      const lesson = current ? lessonById(current.lessonId) : undefined
      if (!current || !lesson) return 'ignored'
      const result = placeStudent(current, lesson, point)
      if (result.kind === 'correct' || result.kind === 'wrong') commit(result.session)
      return result.kind
    },
    proceed: () => {
      const current = get().session
      const lesson = current ? lessonById(current.lessonId) : undefined
      if (!current || !lesson) return
      commit(proceed(current, lesson))
    },
    back: () => {
      const current = get().session
      const lesson = current ? lessonById(current.lessonId) : undefined
      if (!current || !lesson) return
      commit(stepBack(current, lesson))
    },
    restart: () => {
      const current = get().session
      const lesson = current ? lessonById(current.lessonId) : undefined
      if (!current || !lesson) return
      commit(restartSession(current, lesson), true)
    },
  }
})
