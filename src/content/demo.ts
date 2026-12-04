import type { Move } from '@/game/types'

/** 首页展示用的示意残局，未成五。 */
export const DEMO_MOVES: Move[] = [
  { point: { x: 7, y: 7 }, player: 'black' },
  { point: { x: 6, y: 7 }, player: 'white' },
  { point: { x: 8, y: 8 }, player: 'black' },
  { point: { x: 7, y: 6 }, player: 'white' },
  { point: { x: 6, y: 8 }, player: 'black' },
  { point: { x: 8, y: 6 }, player: 'white' },
  { point: { x: 8, y: 7 }, player: 'black' },
  { point: { x: 6, y: 6 }, player: 'white' },
  { point: { x: 7, y: 8 }, player: 'black' },
]
