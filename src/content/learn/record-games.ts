import type { LearnRecord, LearnStep, Lesson } from '@/learn/types'

type AnnotatedMove = { point: string; why: string; task?: string; hint?: string }

function gameMoves(moves: readonly AnnotatedMove[]): LearnStep[] {
  return moves.map(({ point, why, task, hint }, index) => index % 2 === 0
    ? {
      kind: 'student',
      accept: { kind: 'fixed', points: [point], line: point },
      doing: task ?? '', why, watch: '', hint: hint ?? '', after: why, critical: !!task,
    }
    : { kind: 'white', reply: { kind: 'fixed', point }, why, watch: '' },
  )
}

export const RECORD_GAMES: readonly Lesson[] = [
  {
    id: 'game-missed-block', stage: '入门', title: '漏挡之后', summary: '白棋用一条横线赢下完整一局。',
    scenes: [{ id: 'main', title: '先看对手的四', setup: [], steps: gameMoves([
      { point: 'H8', why: '黑棋从中间开始。' },
      { point: 'H9', why: '白棋在附近落子。' },
      { point: 'I8', why: '黑棋横着连了两颗。' },
      { point: 'I9', why: '白棋也横着连了两颗。' },
      { point: 'G9', task: '按这份示范走，堵住两颗白棋的左边。', hint: '沿着两颗白棋横着找左边的空位。', why: '左边有黑棋，白棋只能向右延伸。' },
      { point: 'J9', why: '白棋向右接到了三颗。' },
      { point: 'H7', why: '黑棋想从自己的棋形发动进攻。' },
      { point: 'K9', why: '白棋已连四，右端再下一颗就会赢。' },
      { point: 'I7', why: '黑棋这一手没挡住白棋空着的右端。' },
      { point: 'L9', why: '白棋在右端补成五颗。黑棋上一手需要先挡这里。' },
    ]) }],
  },
  {
    id: 'game-double-threat', stage: '提高', title: '让对手来不及挡', summary: '用一手同时做出一条四和一条活三。',
    scenes: [{ id: 'main', title: '同时接两条线', setup: [], steps: gameMoves([
      { point: 'H8', why: '黑棋先占棋盘中间。' },
      { point: 'E8', why: '白棋选择同一排的左侧。' },
      { point: 'F8', why: '黑棋在这一排准备连子。' },
      { point: 'F7', why: '白棋从下方接近。' },
      { point: 'G8', why: '黑棋把横向的棋接成三颗。' },
      { point: 'F6', why: '白棋竖着接了两颗。' },
      { point: 'I6', why: '黑棋在右边开始准备另一条线。' },
      { point: 'G6', why: '白棋在附近继续接子。' },
      { point: 'I7', why: '黑棋竖着接了两颗。' },
      { point: 'J7', why: '白棋还没有封住黑棋两条线的交叉点。' },
      { point: 'I8', task: '找一个能同时接上横线和竖线的点。', hint: '看看黑棋横线的右端与竖线相交在哪里。', why: '这一手横向成四，竖向成了活三。' },
      { point: 'J8', why: '白棋必须先挡横着的四。' },
      { point: 'I9', task: '按这份示范走，在竖线的上端接成活四。', hint: '横着已经被挡了，继续沿竖线往上数。', why: '竖着的四颗两端都空着。' },
      { point: 'I5', why: '白棋只能堵住下端。' },
      { point: 'I10', task: '下在还空着的一头。', hint: '看看白棋挡的是哪一端。', why: '黑棋在另一头连成五颗。' },
    ]) }],
  },
]

export const ORIGINAL_RECORDS: readonly LearnRecord[] = RECORD_GAMES.map((lesson) => ({
  id: `rec-${lesson.id}`,
  stage: lesson.stage,
  title: lesson.title,
  summary: lesson.summary,
  lessonId: lesson.id,
  sceneId: 'main',
  result: lesson.id === 'game-missed-block' ? 'white-win' : 'black-win',
  kind: 'game',
  source: '项目原创',
}))
