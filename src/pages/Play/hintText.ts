import type { GomokuHint } from '@/ai/hint'
import { formatPoint } from '@/game/notation'

const HINT_TEXT: Record<GomokuHint['kind'], readonly [string, string, string]> = {
  win: ['先找一条快要连成五的棋线。', '顺着标出的棋线，找能连成五的空点。', '下在这里，这手就能连成五。'],
  block: ['对手下一手能成五，先找需要挡住的棋线。', '看看标出的对手棋子，找它成五要用的空点。', '下在这里就能堵住对手唯一的成五点。'],
  multipleThreats: ['对手有不止一个成五点。', '沿着标出的棋线找空点。这手只能挡住其中一个。', '这手能堵住一个成五点，对手还有别的成五点。'],
  openThree: ['找一处能把自己的棋子连起来的位置。', '看看标出的棋子，在哪里补一颗能做成活三？', '这一步做成活三，为接成活四做准备。'],
  suggestion: ['看看哪里能让自己的棋子互相照应。', '留意已有棋子附近的空位，想想之后怎么连起来。', ''],
}

export function hintMessage({ result, level }: { result: GomokuHint | null; level: 0 | 1 | 2 | 3 }) {
  if (!result || level === 0) return ''
  if (level === 3) return `推荐落在 ${formatPoint(result.point)}。${HINT_TEXT[result.kind][2]}`
  if (result.kind === 'multipleThreats' && level === 1 && result.threatCount) {
    return `对手有 ${result.threatCount} 个成五点，这手只能挡住其中一个。`
  }
  return HINT_TEXT[result.kind][level - 1]
}
