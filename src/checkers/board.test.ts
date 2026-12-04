import { describe, expect, it } from 'vitest'
import { verticalNeighbor } from '@/checkers/board'

describe('跳棋键盘竖直移动', () => {
  it('连续按上或下时交替走左右斜向，焦点回到同一条竖线', () => {
    expect(verticalNeighbor('q0r0', 'ArrowUp', false)).toBe('q0r-1')
    expect(verticalNeighbor('q0r-1', 'ArrowUp', true)).toBe('q1r-2')
    expect(verticalNeighbor('q0r0', 'ArrowUp', true)).toBe('q1r-1')
    expect(verticalNeighbor('q1r-1', 'ArrowUp', false)).toBe('q1r-2')

    expect(verticalNeighbor('q0r0', 'ArrowDown', false)).toBe('q-1r1')
    expect(verticalNeighbor('q-1r1', 'ArrowDown', true)).toBe('q-1r2')
    expect(verticalNeighbor('q0r0', 'ArrowDown', true)).toBe('q0r1')
    expect(verticalNeighbor('q0r1', 'ArrowDown', false)).toBe('q-1r2')
  })
})
