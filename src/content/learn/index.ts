import type { LearnProgress, LearnRecord, Lesson, Scene, StageName } from '@/learn/types'
import { checkpointKey } from '@/learn/progress'
import { COACH_LESSONS, LESSONS } from '@/content/learn/lessons'
import { RECORDS } from '@/content/learn/records'
import { RECORD_GAMES } from '@/content/learn/record-games'

export { GUIDE_SECTIONS } from '@/content/learn/guide'
export { COACH_LESSONS, LESSONS } from '@/content/learn/lessons'
export { RECORDS } from '@/content/learn/records'

export const LEARN_STAGES: readonly StageName[] = ['入门', '进阶', '提高']

export const FILLER_NOTE = '四个角上的棋子是摆局面用的，这一步不用看'

const FILLERS = new Set(['A1', 'O1', 'A15', 'O15'])

export function usesFillerCorners(setup: readonly string[]): boolean {
  return setup.some((notation) => FILLERS.has(notation))
}

export function lessonById(id: string): Lesson | undefined {
  return [...LESSONS, ...COACH_LESSONS, ...RECORD_GAMES].find((lesson) => lesson.id === id)
}

export function learningLink(progress: LearnProgress): { to: string; label: string } {
  const { recent } = progress
  if (recent && progress.checkpoints[checkpointKey(recent)]) {
    if (recent.mode === 'practice' && lessonById(recent.id) && !progress.completedLessonIds.includes(recent.id)) {
      return { to: `/learn/lesson/${recent.id}`, label: '继续学棋' }
    }
    const completed = recent.mode === 'watch' ? progress.watchedRecordIds : progress.followedRecordIds
    if (recent.mode !== 'practice' && recordById(recent.id) && !completed.includes(recent.id)) {
      return { to: `/learn/record/${recent.id}?mode=${recent.mode}`, label: '继续学棋' }
    }
  }
  const next = [...LESSONS, ...COACH_LESSONS].find((lesson) => !progress.completedLessonIds.includes(lesson.id))
  if (next) {
    return {
      to: `/learn/lesson/${next.id}`,
      label: next.id === LESSONS[0]?.id ? '开始学棋' : '继续学棋',
    }
  }
  return { to: '/learn', label: '学棋' }
}

export function recordById(id: string): LearnRecord | undefined {
  return RECORDS.find((record) => record.id === id)
}

export function sceneById(lesson: Lesson, sceneId: string): Scene | undefined {
  return lesson.scenes.find((scene) => scene.id === sceneId)
}

const stageRank: Record<StageName, number> = { 入门: 0, 进阶: 1, 提高: 2 }

export function orderedRecords(): LearnRecord[] {
  return RECORDS.map((record, index) => ({ record, index }))
    .sort((a, b) => stageRank[a.record.stage] - stageRank[b.record.stage] || a.index - b.index)
    .map((item) => item.record)
}
