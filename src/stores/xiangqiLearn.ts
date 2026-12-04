import { create } from 'zustand'
import { browserStorage, type StorageIssue, type XiangqiStorage } from '@/xiangqi/storage'
import { loadLearn, saveLearn, type LearnArchive, type LessonCursor } from '@/xiangqi/learnStorage'

type LearnStore = LearnArchive & {
  issue: StorageIssue
  saveCursor: (cursor: LessonCursor) => void
  markWatched: (key: string) => void
  markSolved: (key: string) => void
  completeLesson: (id: string) => void
}

export function createXiangqiLearnStore(storage: XiangqiStorage | null | undefined = browserStorage()) {
  const loaded = loadLearn(storage)
  return create<LearnStore>((set, get) => {
    function write(next: LearnArchive) {
      set({ ...next, issue: saveLearn(storage, next) })
    }
    return {
      ...loaded,
      saveCursor: (cursor) => write({ ...get(), cursor, cursorIssue: false }),
      markWatched: (key) => write({ ...get(), watched: get().watched.includes(key) ? get().watched : [...get().watched, key], cursorIssue: false }),
      markSolved: (key) => write({ ...get(), solved: get().solved.includes(key) ? get().solved : [...get().solved, key], cursorIssue: false }),
      completeLesson: (id) => {
        const completedLessonIds = get().completedLessonIds.includes(id) ? get().completedLessonIds : [...get().completedLessonIds, id]
        const cursor = get().cursor?.lessonId === id ? null : get().cursor
        write({ ...get(), completedLessonIds, cursor, cursorIssue: false })
      },
    }
  })
}

export const useXiangqiLearn = createXiangqiLearnStore()
