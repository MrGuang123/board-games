export const EMPTY = 0
export const SELF = 1
export const OPP = 2

export const FIVE = 1
export const OPEN_FOUR = 2
export const RUSH_FOUR = 3
export const OPEN_THREE = 4
export const SLEEP_THREE = 5
export const OPEN_TWO = 6
export const SLEEP_TWO = 7
export const NONE = 8

const SHAPE_SCORE = [0, 100_000, 10_000, 1_200, 1_000, 150, 100, 15, 0]
const SHAPE_CACHE = new Int8Array(3 ** 9)
const scratch = new Int8Array(9)

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]

function encode(cells: Int8Array): number {
  let key = 0
  for (let i = 0; i < 9; i += 1) key = key * 3 + cells[i]!
  return key
}

function hasFiveThroughCenter(cells: Int8Array): boolean {
  let count = 1
  for (let i = 3; i >= 0 && cells[i] === SELF; i -= 1) count += 1
  for (let i = 5; i <= 8 && cells[i] === SELF; i += 1) count += 1
  return count >= 5
}

function fivePointCount(cells: Int8Array): number {
  let count = 0
  for (let i = 0; i < 9; i += 1) {
    if (cells[i] !== EMPTY) continue
    cells[i] = SELF
    if (hasFiveThroughCenter(cells)) count += 1
    cells[i] = EMPTY
  }
  return count
}

function computeShape(cells: Int8Array, depth = 0): number {
  if (hasFiveThroughCenter(cells)) return FIVE
  const fives = fivePointCount(cells)
  if (fives >= 2) return OPEN_FOUR
  if (fives === 1) return RUSH_FOUR

  let openThree = false
  let rushFour = false
  let openTwo = false
  let sleepThree = false
  for (let i = 0; i < 9; i += 1) {
    if (cells[i] !== EMPTY) continue
    cells[i] = SELF
    const next = shapeOf(cells, depth + 1)
    cells[i] = EMPTY
    if (next === OPEN_FOUR) openThree = true
    else if (next === RUSH_FOUR) rushFour = true
    else if (next === OPEN_THREE) openTwo = true
    else if (next === SLEEP_THREE) sleepThree = true
  }
  if (openThree) return OPEN_THREE
  if (rushFour) return SLEEP_THREE
  if (openTwo) return OPEN_TWO
  if (sleepThree) return SLEEP_TWO
  return NONE
}

function shapeOf(cells: Int8Array, depth = 0): number {
  if (depth > 12) return NONE
  const key = encode(cells)
  const cached = SHAPE_CACHE[key] ?? 0
  if (cached !== 0) return cached
  SHAPE_CACHE[key] = NONE
  const copy = cells.slice()
  const shape = computeShape(copy, depth)
  SHAPE_CACHE[key] = shape
  return shape
}

function fillWindow(board: Int8Array, x: number, y: number, dx: number, dy: number, self: number): void {
  for (let offset = -4; offset <= 4; offset += 1) {
    const nx = x + dx * offset
    const ny = y + dy * offset
    let value = OPP
    if (offset === 0) value = SELF
    else if (nx >= 0 && ny >= 0 && nx < 15 && ny < 15) {
      const cell = board[ny * 15 + nx]!
      if (cell === EMPTY) value = EMPTY
      else if (cell === self) value = SELF
      else value = OPP
    }
    scratch[offset + 4] = value
  }
}

export function directionalShape(
  board: Int8Array,
  x: number,
  y: number,
  dx: number,
  dy: number,
  self: number,
): number {
  fillWindow(board, x, y, dx, dy, self)
  return shapeOf(scratch)
}

export function lineShapes(board: Int8Array, x: number, y: number, self: number): number[] {
  const shapes: number[] = []
  for (const [dx, dy] of DIRS) shapes.push(directionalShape(board, x, y, dx, dy, self))
  return shapes
}

export function scoreShapes(shapes: readonly number[]): number {
  let openFour = 0
  let rush = 0
  let openThree = 0
  let extra = 0
  for (const shape of shapes) {
    if (shape === FIVE) return SHAPE_SCORE[FIVE]!
    if (shape === OPEN_FOUR) openFour += 1
    else if (shape === RUSH_FOUR) rush += 1
    else if (shape === OPEN_THREE) openThree += 1
    else extra += SHAPE_SCORE[shape] ?? 0
  }
  if (openFour > 0) return SHAPE_SCORE[OPEN_FOUR]! + extra
  if (rush >= 2 || (rush >= 1 && openThree >= 1)) return SHAPE_SCORE[OPEN_FOUR]! + extra
  if (openThree >= 2) return 5_000 + extra
  return rush * SHAPE_SCORE[RUSH_FOUR]! + openThree * SHAPE_SCORE[OPEN_THREE]! + extra
}

export type Threat = 'five' | 'openFour' | 'doubleRush' | 'rushThree' | 'doubleThree'

export function threatOf(shapes: readonly number[]): Threat | null {
  let openFour = 0
  let rush = 0
  let openThree = 0
  for (const shape of shapes) {
    if (shape === FIVE) return 'five'
    if (shape === OPEN_FOUR) openFour += 1
    else if (shape === RUSH_FOUR) rush += 1
    else if (shape === OPEN_THREE) openThree += 1
  }
  if (openFour > 0) return 'openFour'
  if (rush >= 2) return 'doubleRush'
  if (rush >= 1 && openThree >= 1) return 'rushThree'
  if (openThree >= 2) return 'doubleThree'
  return null
}

export function shapeScore(shape: number): number {
  return SHAPE_SCORE[shape] ?? 0
}
