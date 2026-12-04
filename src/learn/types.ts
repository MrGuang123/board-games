export type StageName = '入门' | '进阶' | '提高'

export type FixedAccept = {
  kind: 'fixed'
  points: readonly string[]
  line: string
}

export type BranchAccept = {
  kind: 'branch'
  choices: readonly { white: string; points: readonly string[]; line: string; hint: string }[]
}

export type StudentStep = {
  kind: 'student'
  accept: FixedAccept | BranchAccept
  doing: string
  why: string
  watch: string
  hint: string
  after: string
  goal?: 'win' | 'block' | 'empty'
  showPoints?: boolean
  critical?: boolean
}

export type FixedReply = { kind: 'fixed'; point: string }

export type BranchReply = {
  kind: 'branch'
  choices: readonly { student: string; point: string }[]
}

export type WhiteStep = {
  kind: 'white'
  reply: FixedReply | BranchReply
  why: string
  watch: string
}

export type LearnStep = StudentStep | WhiteStep

export type Scene = {
  id: string
  title: string
  setup: readonly string[]
  position?: { black: readonly string[]; white: readonly string[]; next: 'black' | 'white' }
  independent?: boolean
  steps: readonly LearnStep[]
}

export type Lesson = {
  id: string
  stage: StageName
  title: string
  summary: string
  scenes: readonly Scene[]
  coach?: boolean
}

export type LearnRecord = {
  id: string
  stage: StageName
  title: string
  summary: string
  lessonId: string
  sceneId: string
  result: 'black-win' | 'white-win' | 'draw' | 'playing'
  kind?: 'game' | 'example'
  source?: string
}

export type GuideBlock =
  | { kind: 'p'; text: string }
  | { kind: 'ol'; items: readonly string[] }
  | { kind: 'shapes'; rows: readonly { name: string; shape: string; note: string }[] }

export type GuideSection = {
  id: string
  title: string
  blocks: readonly GuideBlock[]
}

export type LearnActivity = { mode: 'practice' | 'watch' | 'follow'; id: string }

export const LEARN_CONTENT_VERSION = 1

export type LearnCheckpoint = {
  contentVersion: number
  sceneId: string
  stepIndex: number
  phase: 'student' | 'correct' | 'white' | 'demo' | 'done'
  cursor: number
  moves: string[]
  independent: boolean
  usedHint: boolean
}

export type LearnProgress = {
  version: 2
  completedLessonIds: string[]
  independentLessonIds: string[]
  completedRecordIds: string[]
  watchedRecordIds: string[]
  followedRecordIds: string[]
  recent: LearnActivity | null
  checkpoints: Record<string, LearnCheckpoint>
}
