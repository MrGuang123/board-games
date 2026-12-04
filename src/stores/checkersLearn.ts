import { create } from 'zustand'
import { browserStorage, type CheckersStorage, type StorageIssue } from '@/checkers/storage'
import {
  emptyLearn, loadLearn, saveLearn,
  type LearnArchive, type LessonCursor, type RecordProgress,
} from '@/checkers/learnStorage'

type LearnStore = LearnArchive & {
  issue: StorageIssue
  saveCursor: (cursor: LessonCursor) => void
  completeLesson: (id: string) => void
  saveRecord: (id: string, progress: RecordProgress) => void
}

export function createCheckersLearnStore(storage: CheckersStorage | null | undefined = browserStorage()) {
  const loaded = loadLearn(storage)
  return create<LearnStore>((set, get) => {
    function write(next: LearnArchive) {
      set({ ...next, issue: saveLearn(storage, next) })
    }
    return {
      ...loaded,
      saveCursor: (cursor) => write({ ...get(), cursor, cursorIssue: false }),
      completeLesson: (id) => {
        const completedLessonIds = get().completedLessonIds.includes(id)
          ? get().completedLessonIds
          : [...get().completedLessonIds, id]
        const cursor = get().cursor?.lessonId === id ? null : get().cursor
        write({ ...get(), completedLessonIds, cursor, cursorIssue: false })
      },
      saveRecord: (id, progress) => write({ ...get(), records: { ...get().records, [id]: progress } }),
    }
  })
}

export const useCheckersLearn = createCheckersLearnStore()

export function emptyRecordProgress(): RecordProgress {
  return { watch: 0, follow: 0, watched: false, followed: false }
}

export { emptyLearn }
