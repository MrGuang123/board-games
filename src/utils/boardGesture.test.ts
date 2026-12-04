import { describe, expect, it } from 'vitest'
import { createBoardGesture } from './boardGesture'

const touch = (pointerId: number, clientX = 0, clientY = 0) => ({
  pointerId,
  pointerType: 'touch',
  clientX,
  clientY,
  button: 0,
})

describe('棋盘指针手势', () => {
  it('同一点连续轻触分别产生一次确认机会，并沿用按下时的指针类型', () => {
    const gesture = createBoardGesture()
    for (const id of [1, 2]) {
      expect(gesture.down(touch(id))).toBe(false)
      gesture.up({ ...touch(id, 2), pointerType: '' })
      expect(gesture.take(id)).toBe('touch')
      expect(gesture.take(id)).toBeNull()
    }
  })

  it('拖动、第二指和取消都不会产生确认机会', () => {
    const gesture = createBoardGesture()
    gesture.down(touch(1))
    expect(gesture.move(touch(1, 7))).toBe(true)
    gesture.up(touch(1))
    expect(gesture.take(1)).toBeNull()

    gesture.down(touch(2))
    expect(gesture.down(touch(3))).toBe(true)
    gesture.up(touch(3))
    gesture.up(touch(2))
    expect(gesture.take(2)).toBeNull()

    gesture.down(touch(4))
    gesture.cancel()
    gesture.up(touch(4))
    expect(gesture.take(4)).toBeNull()
  })

  it('非主键按下不会留下确认机会', () => {
    const gesture = createBoardGesture()
    const pointer = { ...touch(1), button: 2 }
    expect(gesture.down(pointer)).toBe(false)
    gesture.up(pointer)
    expect(gesture.take(1)).toBeNull()
  })

  it('鼠标用右键释放组合手势时不会落子', () => {
    const gesture = createBoardGesture()
    const pointer = { ...touch(1), pointerType: 'mouse' }
    gesture.down(pointer)
    gesture.up({ ...pointer, button: 2 })
    expect(gesture.take(pointer.pointerId)).toBeNull()
  })
})
