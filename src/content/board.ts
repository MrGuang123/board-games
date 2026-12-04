import type { Point } from '@/game/types'

export const BOARD_SIZE = 15
export const WIN_LENGTH = 5
export const CELL_SIZE = 1
export const GRID_SPAN = (BOARD_SIZE - 1) * CELL_SIZE
export const BOARD_PADDING = 1.2
export const BOARD_SIDE = GRID_SPAN + BOARD_PADDING * 2
export const BOARD_THICKNESS = 0.8
export const BOARD_BEVEL = 0.08
export const STONE_DIAMETER = 0.92
export const STONE_HEIGHT = 0.36
export const HIT_RADIUS = CELL_SIZE / 2

export const CAMERA_FOV = 40
export const CAMERA_ELEVATION = 55
export const CAMERA_MAX_POLAR = 65
export const CAMERA_DISTANCE_SCALE = { min: 0.6, max: 1.6 } as const
export const VIEW_MARGIN = 0.08

/** D4、L4、H8、D12、L12 */
export const STAR_POINTS: readonly Point[] = [
  { x: 3, y: 3 },
  { x: 11, y: 3 },
  { x: 7, y: 7 },
  { x: 3, y: 11 },
  { x: 11, y: 11 },
]

export const COLOR = {
  wood: '#D8A865',
  woodLight: '#E6BF80',
  woodDark: '#B98544',
  woodSide: '#8C6239',
  line: '#2B1D12',
  coordinate: '#5A3F25',
  blackStone: '#161616',
  whiteStone: '#F1EEE6',
  lastMove: '#E5484D',
  win: '#FBBF24',
  winMuted: '#9DB4D6',
  backgroundEdge: '#0C0A09',
  backgroundCenter: '#1F1A15',
  table: '#1A120E',
  keyLight: '#FFE8C7',
  rimLight: '#BFD4FF',
  sky: '#FFF6E8',
  ground: '#3A2A1C',
} as const
