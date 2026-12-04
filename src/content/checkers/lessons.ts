import { coralInTarget, type CheckersLesson } from '@/checkers/study'
import { applyMove, targetCount } from '@/checkers/rules'
import type { Move } from '@/checkers/types'

const step: Move = { kind: 'step', from: 'q-3r5', to: 'q-3r4' }
const transferStep: Move = { kind: 'step', from: 'q2r0', to: 'q2r-1' }
const jumpOwn: Move = { kind: 'jump', from: 'q0r0', path: ['q2r0'] }
const jumpJade: Move = { kind: 'jump', from: 'q0r0', path: ['q0r-2'] }
const chain: Move = { kind: 'jump', from: 'q0r0', path: ['q2r0', 'q2r2'] }
const bridge: Move = { kind: 'step', from: 'q2r0', to: 'q1r0' }
const bridgeJump: Move = { kind: 'jump', from: 'q0r0', path: ['q0r-2'] }
const otherJump: Move = { kind: 'jump', from: 'q-2r0', path: ['q0r0'] }
const campStep: Move = { kind: 'step', from: 'q2r-6', to: 'q3r-6' }
const enterA: Move = { kind: 'step', from: 'q1r-4', to: 'q1r-5' }
const enterB: Move = { kind: 'step', from: 'q2r-4', to: 'q2r-5' }

export const CHECKERS_LESSONS: CheckersLesson[] = [
  {
    id: 'step',
    title: '选棋走一步',
    summary: '选自己的棋子，走到旁边的空孔。',
    scenes: [
      {
        id: 'watch',
        role: 'watch',
        prompt: '看这颗珊瑚。它向左上走到旁边的空孔，这一手就结束了。',
        pieces: [{ hole: 'q-3r5', side: 'coral' }],
        turn: 'coral',
        demo: step,
        success: '看完了，换你走。',
      },
      {
        id: 'try',
        role: 'play',
        prompt: '选中珊瑚，走到任意一个相邻的空孔，再按完成这手。',
        pieces: [{ hole: 'q-3r5', side: 'coral' }],
        turn: 'coral',
        hint: { piece: 'q-3r5', direction: '向左上', target: 'q-3r4' },
        accept: (move) => move.kind === 'step',
        success: '走对了。走完一步就轮到对方。',
      },
      {
        id: 'transfer',
        role: 'play',
        prompt: '换了一颗棋、换了一个地方。再自己走一步。',
        pieces: [{ hole: 'q2r0', side: 'coral' }],
        turn: 'coral',
        hint: { piece: 'q2r0', direction: '向左上', target: 'q2r-1' },
        accept: (move) => move.kind === 'step',
        success: '换了位置也会走一步。',
      },
    ],
  },
  {
    id: 'jump',
    title: '跳过一颗棋',
    summary: '越过紧挨着的棋子，落在它后面的空孔。',
    scenes: [
      {
        id: 'watch',
        role: 'watch',
        prompt: '珊瑚向右跳过另一颗珊瑚。被跳过的棋还停在原来的孔里。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q1r0', side: 'coral' },
        ],
        turn: 'coral',
        demo: jumpOwn,
        success: '跳过去之后，中间那颗棋没有消失。',
      },
      {
        id: 'try',
        role: 'play',
        prompt: '选左边的珊瑚，跳过旁边那颗，落到后面的空孔。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q1r0', side: 'coral' },
        ],
        turn: 'coral',
        hint: { piece: 'q0r0', direction: '向右', target: 'q2r0' },
        accept: (move) => move.kind === 'jump',
        success: '跳对了。中间的棋还在原位。',
      },
      {
        id: 'transfer',
        role: 'play',
        prompt: '这次中间是翡翠。换个方向，跳过它。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q0r-1', side: 'jade' },
        ],
        turn: 'coral',
        hint: { piece: 'q0r0', direction: '向左上', target: 'q0r-2' },
        accept: (move) => move.kind === 'jump',
        success: '对方的棋也可以跳过，而且不会被吃掉。',
      },
    ],
  },
  {
    id: 'chain',
    title: '连跳与停下',
    summary: '同一颗棋可以换方向接着跳，也可以停下来。',
    scenes: [
      {
        id: 'watch',
        role: 'watch',
        prompt: '先向右跳，再转向下跳。这仍是一手。跳的过程中可以退回一跳。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q1r0', side: 'jade' },
          { hole: 'q2r1', side: 'coral' },
        ],
        turn: 'coral',
        demo: chain,
        success: '两跳都用的是同一颗棋。',
      },
      {
        id: 'try',
        role: 'play',
        prompt: '用同一颗珊瑚完成两跳，方向要变一下。预览后可以退回一跳，再按完成这手。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q1r0', side: 'jade' },
          { hole: 'q2r1', side: 'coral' },
        ],
        turn: 'coral',
        hint: { piece: 'q0r0', direction: '先向右，再向下', target: 'q2r2' },
        accept: (move) => move.kind === 'jump' && move.path.length >= 2,
        success: '连跳两下也只算一手。',
      },
      {
        id: 'transfer',
        role: 'play',
        prompt: '换个位置，再连跳两下。',
        pieces: [
          { hole: 'q-2r0', side: 'coral' },
          { hole: 'q-1r0', side: 'jade' },
          { hole: 'q0r1', side: 'jade' },
        ],
        turn: 'coral',
        hint: { piece: 'q-2r0', direction: '先向右，再向下', target: 'q0r2' },
        accept: (move) => move.kind === 'jump' && move.path.length >= 2,
        success: '换了位置，也能自己连跳。',
      },
    ],
  },
  {
    id: 'bridge',
    title: '找路和搭桥',
    summary: '有两条都能用的路。可以先跳，也可以先摆一颗棋当跳板。',
    scenes: [
      {
        id: 'watch',
        role: 'watch',
        prompt: '右边这颗珊瑚向左走一步，就站到了跳板的位置。下一手可以越过它。现在直接向左上跳也可以。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q2r0', side: 'coral' },
          { hole: 'q0r-1', side: 'jade' },
        ],
        turn: 'coral',
        demo: bridge,
        success: '两条路都算完成目标。',
      },
      {
        id: 'try',
        role: 'play',
        prompt: '可以让右边的珊瑚走到中间当跳板，也可以让中间的珊瑚现在就跳过翡翠。',
        pieces: [
          { hole: 'q0r0', side: 'coral' },
          { hole: 'q2r0', side: 'coral' },
          { hole: 'q0r-1', side: 'jade' },
        ],
        turn: 'coral',
        hint: { piece: 'q2r0', direction: '向左', target: 'q1r0' },
        accept: (move) => (
          (move.kind === 'step' && move.from === 'q2r0' && move.to === 'q1r0')
          || (move.kind === 'jump' && move.from === 'q0r0' && move.path[0] === 'q0r-2')
        ),
        success: '这条路可以用。另一条也算对。',
      },
      {
        id: 'transfer',
        role: 'play',
        prompt: '新局面里有两个方向都能跳。选一条跳过去。',
        pieces: [
          { hole: 'q-2r0', side: 'coral' },
          { hole: 'q-1r0', side: 'jade' },
          { hole: 'q-2r1', side: 'jade' },
        ],
        turn: 'coral',
        hint: { piece: 'q-2r0', direction: '向右', target: 'q0r0' },
        accept: (move) => move.kind === 'jump',
        success: '新局面里，两条跳法都认。',
      },
    ],
  },
  {
    id: 'camp',
    title: '进营与结束',
    summary: '自己的棋要去对面营地。进营以后只能在营地里走。',
    scenes: [
      {
        id: 'watch',
        role: 'watch',
        prompt: '这颗珊瑚已经在上方营地。它只能在营地里面挪，不能再走出去。',
        pieces: [{ hole: 'q2r-6', side: 'coral' }],
        turn: 'coral',
        demo: campStep,
        success: '对面营地就是珊瑚要去的地方。',
      },
      {
        id: 'try',
        role: 'play',
        prompt: '在上方营地里走一步。',
        pieces: [{ hole: 'q2r-6', side: 'coral' }],
        turn: 'coral',
        hint: { piece: 'q2r-6', direction: '向右', target: 'q3r-6' },
        accept: (move) => move.kind === 'step',
        success: '进了自己的对面营地，就留在里面。',
      },
      {
        id: 'short',
        role: 'play',
        prompt: '短局：把两颗珊瑚都送进上方营地。每次走进去一颗就行。',
        pieces: [
          { hole: 'q1r-4', side: 'coral' },
          { hole: 'q2r-4', side: 'coral' },
        ],
        turn: 'coral',
        hint: { piece: 'q1r-4', direction: '向左上', target: 'q1r-5' },
        accept: (move, before) => {
          const applied = applyMove(before, move)
          return applied.ok && targetCount(applied.state.occupants, 'coral') > targetCount(before.occupants, 'coral')
        },
        complete: coralInTarget,
        success: '两颗都进营了。正式对局里，要把 10 颗都送进去才赢。',
      },
    ],
  },
]

export const LESSON_SAMPLES = { step, transferStep, jumpOwn, jumpJade, chain, bridge, bridgeJump, otherJump, campStep, enterA, enterB }
