import { holesIn } from '@/checkers/board'
import type { CheckersRecord } from '@/checkers/study'
import type { PieceSetup } from '@/checkers/types'

const kept = new Set(['q1r-5', 'q2r-5', 'q4r-5'])
const endingPieces: PieceSetup[] = [
  ...holesIn('north').filter((item) => !kept.has(item.id)).map((item) => ({ hole: item.id, side: 'coral' as const })),
  { hole: 'q1r-4', side: 'coral' },
  { hole: 'q2r-4', side: 'coral' },
  { hole: 'q4r-4', side: 'coral' },
  { hole: 'q0r0', side: 'jade' },
]

export const CHECKERS_RECORDS: CheckersRecord[] = [
  {
    id: 'route',
    title: '选对路线',
    summary: '这颗珊瑚可以连跳两下。棋谱走的是先向右、再向下的那条。',
    pieces: [
      { hole: 'q0r0', side: 'coral' },
      { hole: 'q1r0', side: 'jade' },
      { hole: 'q2r1', side: 'coral' },
    ],
    first: 'coral',
    moves: [
      {
        move: { kind: 'jump', from: 'q0r0', path: ['q2r0', 'q2r2'] },
        text: '第一跳向右，越过翡翠。第二跳转向下。只停在第一跳也合法，但这盘棋谱走完两跳。',
      },
    ],
    result: '珊瑚按棋谱走完了这条连跳。',
  },
  {
    id: 'bridge',
    title: '搭桥',
    summary: '先把一颗棋走到跳板的位置，下一手再跳过去。',
    pieces: [
      { hole: 'q0r0', side: 'coral' },
      { hole: 'q2r0', side: 'coral' },
    ],
    first: 'coral',
    moves: [
      { move: { kind: 'step', from: 'q2r0', to: 'q1r0' }, text: '右边的珊瑚向左走一步，站到同伴旁边，给下一手当跳板。' },
      { move: { kind: 'jump', from: 'q0r0', path: ['q2r0'] }, text: '左边的珊瑚跳过刚摆好的跳板，落到它原来的孔。跳板还留在中间。' },
    ],
    result: '跳板先摆好，下一手才跳。',
  },
  {
    id: 'enter',
    title: '入营',
    summary: '两颗珊瑚就站在上方营地外面，一步一步走进去。',
    pieces: [
      { hole: 'q1r-4', side: 'coral' },
      { hole: 'q2r-4', side: 'coral' },
    ],
    first: 'coral',
    moves: [
      { move: { kind: 'step', from: 'q1r-4', to: 'q1r-5' }, text: '左边这颗走进上方营地。进营之后，它就不能再走出来。' },
      { move: { kind: 'step', from: 'q2r-4', to: 'q2r-5' }, text: '右边这颗也走进上方营地。' },
    ],
    result: '两颗珊瑚都进入了上方营地。',
  },
  {
    id: 'ending',
    title: '走进对面营地',
    summary: '这是一盘下到分出胜负的教学残局。珊瑚还差三颗，翡翠还有一颗在中央。',
    pieces: endingPieces,
    first: 'coral',
    moves: [
      { move: { kind: 'step', from: 'q1r-4', to: 'q1r-5' }, text: '珊瑚先送进一颗。现在上方营地有 8 颗珊瑚。' },
      { move: { kind: 'step', from: 'q0r0', to: 'q1r0' }, text: '轮到翡翠，它在中央向右走一步。' },
      { move: { kind: 'step', from: 'q2r-4', to: 'q2r-5' }, text: '珊瑚再送进一颗，还差最后一颗。' },
      { move: { kind: 'step', from: 'q1r0', to: 'q2r0' }, text: '翡翠继续向右走。' },
      { move: { kind: 'step', from: 'q4r-4', to: 'q4r-5' }, text: '最后一颗珊瑚进入上方营地。10 颗都到了，珊瑚获胜。' },
    ],
    result: '珊瑚把 10 颗棋子全部送进上方营地，这盘结束。',
  },
]

export function checkersRecord(id: string): CheckersRecord | undefined {
  return CHECKERS_RECORDS.find((record) => record.id === id)
}
