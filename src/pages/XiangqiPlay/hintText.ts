import type { XiangqiHint } from '@/xiangqi/ai/hint'
import { pieceAt } from '@/xiangqi/board'
import { describeMove } from '@/xiangqi/notation'
import { pieceLabel } from '@/xiangqi/text'
import type { XiangqiState } from '@/xiangqi/types'

type HintView = {
  level: 1 | 2 | 3
  result: XiangqiHint
}

const IDEAS: Record<XiangqiHint['kind'], string> = {
  win: '找一着能让对局马上获胜的棋。',
  draw: '看看有没有一着会触发和棋判定。',
  loss: '先留意当前局面的长将判定。',
  defend: '先找能解除将军的着法。',
  capture: '看看哪枚自己的棋子有吃子机会。',
  check: '找一着能对对方将帅形成将军的棋。',
  suggestion: '先观察哪些棋子有合适的走法。',
}

function reason({ kind, reason, capture }: XiangqiHint): string {
  if (kind === 'win') {
    if (reason === 'checkmate') return '这着能将死对方。'
    if (reason === 'stalemate') return '这着让对方无棋可走，按家庭规则判困毙。'
    if (reason === 'perpetual-check') return '这着触发长将判定，对方因长将判负。'
    return '这着能结束对局并获胜。'
  }
  if (kind === 'draw') {
    if (reason === 'repetition') return '同一局面第三次出现，这着判和。'
    if (reason === 'no-capture') return '这着后连续 100 着没有吃子，按规则判和。'
    return '这着会结束对局并判和。'
  }
  if (kind === 'loss') return reason === 'perpetual-check' ? '按当前棋谱，这着会因长将判负。' : '这着会按规则判负。'
  if (kind === 'defend') return capture ? `这着吃掉${pieceLabel(capture)}，同时解除将军。` : '这着能解除将军。'
  if (kind === 'capture' && capture) return `这着能吃掉${pieceLabel(capture)}。`
  if (kind === 'check') return '这着能将军，对方需要应将。'
  return ''
}

export function describeHint(state: XiangqiState, { level, result }: HintView): string {
  const general = state.turn === 'red' ? '帅' : '将'
  if (level === 1) return result.inCheck ? `你的${general}被将军了，先找能解除将军的着法。` : IDEAS[result.kind]
  if (level === 2) {
    const piece = pieceAt(state.board, result.move.from)
    if (!piece) return IDEAS[result.kind]
    if (result.inCheck) {
      return piece.kind === 'general'
        ? `看看标出的${general}，找它可以安全走到的位置。`
        : `看看标出的${general}和${pieceLabel(piece)}，想想怎样解除将军。`
    }
    return `可以从标出的${pieceLabel(piece)}想起。`
  }
  return `推荐「${describeMove(state, result.move).line}」。${reason(result)}`
}
