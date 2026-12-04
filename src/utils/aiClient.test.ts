import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInitialState } from '@/game/board'
import { placeStone } from '@/game/rules'
import { requestAiMove } from '@/utils/aiClient'

describe('AI 客户端降级', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it.each(['创建', '发送'])('Worker %s异常时仍提交一手合法着法', (failure) => {
    vi.useFakeTimers()
    vi.stubGlobal('window', { setTimeout, clearTimeout })
    vi.stubGlobal('Worker', class {
      constructor() {
        if (failure === '创建') throw new Error('unavailable')
      }
      postMessage() { throw new Error('message rejected') }
      terminate() {}
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const placed = placeStone(createInitialState(), { x: 7, y: 7 })
    if (!placed.ok) throw new Error('invalid test opening')
    const input = { state: placed.state, level: 'easy' as const, seed: 1 }
    const onResult = vi.fn()
    const cancel = requestAiMove(input, onResult)

    expect(onResult).toHaveBeenCalledTimes(1)
    expect(placeStone(input.state, onResult.mock.calls[0]![0].point).ok).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    cancel()
  })
})
