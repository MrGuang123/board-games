import type { Move } from '@/game/types'

/** 首页展示黑棋横向连五的示例。 */
export const DEMO_MOVES: Move[] = [
  { point: { x: 7, y: 7 }, player: 'black' },
  { point: { x: 6, y: 9 }, player: 'white' },
  { point: { x: 6, y: 7 }, player: 'black' },
  { point: { x: 8, y: 9 }, player: 'white' },
  { point: { x: 8, y: 7 }, player: 'black' },
  { point: { x: 5, y: 5 }, player: 'white' },
  { point: { x: 5, y: 7 }, player: 'black' },
  { point: { x: 9, y: 5 }, player: 'white' },
  { point: { x: 9, y: 7 }, player: 'black' },
]
