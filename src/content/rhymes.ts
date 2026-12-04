export type Rhyme = {
  lines: readonly string[]
}

export const GOMOKU_RHYME: Rhyme = {
  lines: [
    '黑先白后轮流下，',
    '交叉点上放一颗。',
    '横竖斜斜连五子，',
    '更长一点也算赢。',
  ],
}

export const CHECKERS_RHYME: Rhyme = {
  lines: [
    '自己的棋走空孔，',
    '跳过邻居不吃子。',
    '连着跳，能拐弯，',
    '十子进营不出门。',
  ],
}

export const XIANGQI_RHYME: Rhyme = {
  lines: [
    '马走日，象走田，',
    '车走直路炮翻山。',
    '士走斜，将走方，',
    '小卒一去不还乡。',
  ],
}

const CHECKERS_LINES: Record<string, string> = {
  step: '自己的棋走空孔，',
  jump: '跳过邻居不吃子。',
  chain: '连着跳，能拐弯，',
  camp: '十子进营不出门。',
}

const XIANGQI_LINES: Record<string, string> = {
  'watch-chariot': '车走直路',
  'move-chariot': '车走直路',
  'move-again': '车走直路',
  'watch-horse': '马走日',
  'play-horse': '马走日',
  'watch-cannon': '炮翻山',
  'play-cannon': '炮翻山',
  'cannon-check': '炮翻山',
  'play-soldier': '小卒一去不还乡',
  'play-crossed': '小卒一去不还乡',
  'play-elephant': '象走田',
  'play-palace': '士走斜，将走方',
  'watch-check': '车走直路',
  escape: '将走方',
}

export function checkersRhymeLine(lessonId: string): string | null {
  return CHECKERS_LINES[lessonId] ?? null
}

export function xiangqiRhymeLine(sceneId: string): string | null {
  return XIANGQI_LINES[sceneId] ?? null
}

export function gomokuRhymeLine(lessonId: string, sceneId: string): string | null {
  if (lessonId === 'first-move') return '交叉点上放一颗。'
  if (lessonId === 'take-turns') return '黑先白后轮流下，'
  if (lessonId === 'connect-five' && sceneId === 'long-line') return '更长一点也算赢。'
  if (lessonId === 'connect-five' || lessonId === 'coach-win') return '横竖斜斜连五子，'
  return null
}
