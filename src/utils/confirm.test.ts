import { describe, expect, it } from 'vitest'
import { needsConfirm } from '@/utils/confirm'

describe('走子确认', () => {
  it('三种棋共用触屏、总是和关闭', () => {
    expect(needsConfirm('touch', 'touch')).toBe(true)
    expect(needsConfirm('touch', 'mouse')).toBe(false)
    expect(needsConfirm('touch', 'keyboard')).toBe(false)
    expect(needsConfirm('always', 'mouse')).toBe(true)
    expect(needsConfirm('off', 'touch')).toBe(false)
  })
})
