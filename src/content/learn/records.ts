import type { LearnRecord } from '@/learn/types'
import { ORIGINAL_RECORDS } from '@/content/learn/record-games'

const EXISTING: readonly LearnRecord[] = [
  {
    id: 'rec-opening',
    stage: '提高',
    title: '从中间下到赢',
    summary: '第一手下在 H8，子连在一起，走到黑胜',
    lessonId: 'opening',
    sceneId: 'main',
    result: 'black-win',
  },
  {
    id: 'rec-block-row',
    stage: '入门',
    title: '挡住横着的四',
    summary: '白棋横着只剩一个空位',
    lessonId: 'block-four',
    sceneId: 'row',
    result: 'playing',
  },
  {
    id: 'rec-block-column',
    stage: '入门',
    title: '挡住竖着的四',
    summary: '白棋竖着只剩一个空位',
    lessonId: 'block-four',
    sceneId: 'column',
    result: 'playing',
  },
  {
    id: 'rec-block-diag',
    stage: '入门',
    title: '挡住一条斜线',
    summary: '沿斜线数到只剩的空位',
    lessonId: 'block-diagonal',
    sceneId: 'diag',
    result: 'playing',
  },
  {
    id: 'rec-block-diag-alt',
    stage: '入门',
    title: '挡住另一条斜线',
    summary: '另一条斜线也要挡',
    lessonId: 'block-diagonal',
    sceneId: 'diag-alt',
    result: 'playing',
  },
  {
    id: 'rec-live-three',
    stage: '进阶',
    title: '挡住活三',
    summary: '挡紧挨着三颗的空位',
    lessonId: 'live-three',
    sceneId: 'block',
    result: 'playing',
  },
  {
    id: 'rec-sleep-three',
    stage: '进阶',
    title: '先走自己的活三',
    summary: '一头被堵住的三可以晚一点管',
    lessonId: 'sleep-three',
    sceneId: 'main',
    result: 'playing',
  },
  {
    id: 'rec-two-threats',
    stage: '提高',
    title: '一步两个威胁',
    summary: '横着要挡，竖着也来不及',
    lessonId: 'two-threats',
    sceneId: 'main',
    result: 'black-win',
  },
]

export const RECORDS: readonly LearnRecord[] = [
  ...EXISTING.map((record): LearnRecord => ({
    ...record,
    kind: record.id === 'rec-opening' ? 'game' : 'example',
    source: '项目原创',
  })),
  ...ORIGINAL_RECORDS,
]
