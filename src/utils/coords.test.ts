import { describe, expect, it } from 'vitest'
import { BOARD_SIZE, STONE_HEIGHT } from '@/content/board'
import { formatPoint } from '@/game/notation'
import { pointToWorld, worldToPoint } from '@/utils/coords'

describe('坐标映射', () => {
  it('天元、A1、O15 与世界坐标互转', () => {
    const y = STONE_HEIGHT / 2
    expect(pointToWorld({ x: 7, y: 7 })).toEqual({ x: 0, y, z: 0 })
    expect(pointToWorld({ x: 0, y: 0 })).toEqual({ x: -7, y, z: 7 })
    expect(pointToWorld({ x: 14, y: 14 })).toEqual({ x: 7, y, z: -7 })
    expect(worldToPoint(0, 0)).toEqual({ x: 7, y: 7 })
    expect(worldToPoint(-7, 7)).toEqual({ x: 0, y: 0 })
    expect(worldToPoint(7, -7)).toEqual({ x: 14, y: 14 })
  })

  it('半格以内吸附，超出则忽略', () => {
    expect(worldToPoint(0.4, -0.4)).toEqual({ x: 7, y: 7 })
    expect(worldToPoint(0.6, 0)).toEqual({ x: 8, y: 7 })
    expect(worldToPoint(-7.5, 7)).toEqual({ x: 0, y: 0 })
    expect(worldToPoint(7.5, -7)).toEqual({ x: 14, y: 14 })
    expect(worldToPoint(-7.6, 7)).toBeNull()
    expect(worldToPoint(7.6, -7)).toBeNull()
    expect(worldToPoint(0, 8)).toBeNull()
  })

  it('225 个交叉点往返后记谱不变', () => {
    for (let y = 0; y < BOARD_SIZE; y += 1) {
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        const world = pointToWorld({ x, y })
        expect(formatPoint(worldToPoint(world.x, world.z)!)).toBe(formatPoint({ x, y }))
      }
    }
  })
})
