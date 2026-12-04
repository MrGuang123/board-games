import { directionName, hole, REGION_NAME } from '@/checkers/board'
import { emptyTargetHoles, moveEnd, PIECE_COUNT, playCount, STALL_LIMIT, targetCount } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

const STALL_NOTICE = STALL_LIMIT - 20

export function sideName(side: Side): string {
  return side === 'coral' ? '珊瑚' : '翡翠'
}

export function sideShape(side: Side): string {
  return side === 'coral' ? '菱形' : '圆点'
}

export function sidePlace(side: Side): string {
  return side === 'coral' ? '下方' : '上方'
}

export function sideLabel(side: Side): string {
  return `${sideName(side)}（${sidePlace(side)}${sideShape(side)}）`
}

export function holeLabel(id: string, owner: Side | null): string {
  const place = REGION_NAME[hole(id).region]
  if (!owner) return `空孔，${place}`
  return `${sideName(owner)}${sideShape(owner)}，${place}`
}

export function describeMove(side: Side, move: Move): string {
  const from = REGION_NAME[hole(move.from).region]
  const end = moveEnd(move)
  const to = REGION_NAME[hole(end).region]
  const direction = directionName(move.from, move.kind === 'step' ? move.to : move.path[0]) ?? ''
  if (move.kind === 'step') return `${sideName(side)}${direction}走一步，从${from}到${to}`
  return `${sideName(side)}${direction}起跳，连跳 ${move.path.length} 下，从${from}落到${to}`
}

export function passText(side: Side): string {
  return `${sideName(side)}没有可以走的棋，这一手停过。`
}

export function turnText(state: CheckersState): string {
  if (state.status === 'won' && state.winner) return `${sideLabel(state.winner)}获胜`
  if (state.status === 'draw') return '这局和棋'
  return `轮到${sideLabel(state.turn)}`
}

export function resultText(state: CheckersState): string | null {
  if (state.status === 'won' && state.winner) {
    return `${sideLabel(state.winner)}的 ${PIECE_COUNT} 颗棋子都进入了对面营地。共 ${playCount(state.events)} 手。`
  }
  if (state.reason === 'double-pass') return '双方都走不了，这局和棋。'
  if (state.reason === 'repetition') return '同样的棋子位置和轮到的一方出现了第三次，这局和棋。'
  if (state.reason === 'stall') return `连续 ${STALL_LIMIT} 手没有新的棋子进入对面营地，这局和棋。`
  return null
}

export function campLine(state: CheckersState, side: Side): string {
  const entered = targetCount(state.occupants, side)
  const empty = emptyTargetHoles(state.occupants, side)
  const goal = side === 'coral' ? '上方营地' : '下方营地'
  const progress = `${sideLabel(side)}已进入${goal} ${entered}/${PIECE_COUNT}`
  return empty > 0 ? `${progress}，还空 ${empty} 孔` : progress
}

export function stallText(state: CheckersState): string | null {
  if (state.status !== 'playing' || state.stall < STALL_NOTICE) return null
  return `已经连续 ${state.stall} 手没有棋子新进入对面营地。满 ${STALL_LIMIT} 手会和棋。`
}

export function blockedText(state: CheckersState, side: Side): string | null {
  if (state.status !== 'playing' || !waitingToEnter(state, side)) return null
  if (emptyTargetHoles(state.occupants, side) > 0) return null
  const goal = side === 'coral' ? '上方营地' : '下方营地'
  return `${goal}现在没有空孔，要等里面的棋子先走出来。营地被挡住也不会直接判负。`
}

function waitingToEnter(state: CheckersState, side: Side): boolean {
  const entered = targetCount(state.occupants, side)
  if (entered <= 0 || entered >= PIECE_COUNT) return false
  const own = Object.values(state.occupants).filter((owner) => owner === side).length
  return own > entered
}
