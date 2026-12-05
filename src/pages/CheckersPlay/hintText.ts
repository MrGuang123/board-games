import type { CheckersHint } from '@/checkers/ai/hint'
import { directionName, hole, HOLES } from '@/checkers/board'
import type { Move } from '@/checkers/types'

type HintView = {
  level: 1 | 2 | 3
  result: CheckersHint
}

const FIRST_ROW = Math.min(...HOLES.map(({ r }) => r))

const IDEAS: Record<CheckersHint['kind'], string> = {
  win: '看看最后一颗棋子怎样在这手进营。',
  enterCamp: '找一颗这手就能走进目标营地的棋子。',
  jump: '看看旁边的棋子能不能当跳板。',
  bridge: '想想怎样移动一颗棋子，给另一颗棋搭一座桥。',
  suggestion: '先观察自己的棋子和附近的空孔。',
}

export function hintHoleCoordinate(id: string): string {
  const { q, r } = hole(id)
  const column = HOLES.filter((item) => item.r === r && item.q < q).length + 1
  return `第${r - FIRST_ROW + 1}排第${column}孔`
}

function describeRoute(move: Move): string {
  const origin = hintHoleCoordinate(move.from)
  if (move.kind === 'step') {
    return `推荐从${origin}${directionName(move.from, move.to) ?? ''}走到${hintHoleCoordinate(move.to)}。`
  }
  const hops = move.path.map((to, index) => {
    const direction = directionName(move.path[index - 1] ?? move.from, to) ?? ''
    return `第${index + 1}跳${direction}到${hintHoleCoordinate(to)}`
  })
  return `推荐从${origin}起跳，${hops.join('，')}。`
}

export function describeHint({ level, result }: HintView): string {
  if (level === 1) return IDEAS[result.kind]
  if (level === 2) {
    const origin = hintHoleCoordinate(result.move.from)
    if (result.bridge) return `看看${origin}的棋子，试着借${hintHoleCoordinate(result.bridge)}的跳板。`
    if (result.supported) return `先考虑移动${origin}的棋子，给${hintHoleCoordinate(result.supported)}的棋子搭桥。`
    return `可以从${origin}的棋子想起。`
  }

  const reason = {
    win: '这手能把最后一颗棋子送进目标营地。',
    enterCamp: '这手能把一颗棋子送进目标营地。',
    jump: '用同一颗棋子，按顺序跳过沿途的跳板。',
    bridge: '这手先摆好跳板，局面合适时另一颗棋可以借它起跳。',
    suggestion: '',
  }[result.kind]
  return `${describeRoute(result.move)}${reason}`
}
