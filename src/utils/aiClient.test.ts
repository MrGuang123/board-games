import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GomokuHint } from '@/ai/hint'
import type { AiRequest, AiResponse } from '@/ai/types'
import { AI_TIMEOUT_MS } from '@/content/ai'
import { createInitialState } from '@/game/board'
import { placeStone } from '@/game/rules'
import { requestAiHint, requestAiMove } from '@/utils/aiClient'

class TestWorker {
  static instances: TestWorker[] = []
  onmessage?: (event: { data: AiResponse }) => void
  postMessage = vi.fn<(message: AiRequest) => void>()
  terminate = vi.fn()

  constructor() {
    TestWorker.instances.push(this)
  }
}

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

describe('五子棋提示请求', () => {
  const state = createInitialState()
  const position = { matchId: 3, version: 7 }
  const hint: GomokuHint = { point: { x: 7, y: 7 }, kind: 'suggestion', related: [] }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('window', { setTimeout, clearTimeout })
    vi.stubGlobal('Worker', TestWorker)
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('按用途和局面验证返回结果，重复回包只交付一次', () => {
    const receive = vi.fn()
    requestAiHint({ state, ...position }, receive)
    const worker = TestWorker.instances.at(-1)!
    const { id } = worker.postMessage.mock.lastCall![0]
    expect(worker.postMessage.mock.lastCall![0]).toMatchObject({ purpose: 'hint', ...position })
    worker.onmessage?.({ data: { id: id + 1, ok: true, purpose: 'hint', hint, ...position } })
    expect(receive).not.toHaveBeenCalled()
    const reply = { id, ok: true, purpose: 'hint', hint, ...position } as const
    worker.onmessage?.({ data: reply })
    worker.onmessage?.({ data: reply })
    expect(receive).toHaveBeenCalledExactlyOnceWith(hint)

    requestAiHint({ state, ...position }, receive)
    const second = worker.postMessage.mock.lastCall![0]
    worker.onmessage?.({ data: { ...reply, id: second.id, version: position.version + 1 } })
    expect(receive).toHaveBeenLastCalledWith(null)
    expect(receive).toHaveBeenCalledTimes(2)
  })

  it('电脑应手取代旧提示，且提示无法抢占电脑应手', () => {
    const receive = vi.fn()
    const cancelOldHint = requestAiHint({ state, ...position }, receive)
    const first = TestWorker.instances.at(-1)!
    const { id } = first.postMessage.mock.lastCall![0]
    const moveReceived = vi.fn()
    requestAiMove({ state, level: 'medium', seed: 1 }, moveReceived)
    const second = TestWorker.instances.at(-1)!
    expect(first.terminate).toHaveBeenCalledOnce()
    cancelOldHint()
    first.onmessage?.({ data: { id, ok: true, purpose: 'hint', hint, ...position } })
    expect(receive).not.toHaveBeenCalled()
    requestAiHint({ state, ...position }, receive)
    expect(receive).toHaveBeenCalledExactlyOnceWith(null)
    expect(second.terminate).not.toHaveBeenCalled()
    const stats = { ms: 20, depth: 1, nodes: 1 }
    const point = { x: 7, y: 7 }
    second.onmessage?.({ data: { id: second.postMessage.mock.lastCall![0].id, ok: true, purpose: 'move', point, stats } })
    expect(moveReceived).toHaveBeenCalledExactlyOnceWith({ point, stats })
  })

  it('取消与超时均释放请求，超时后可重新计算提示', () => {
    const receive = vi.fn()
    const cancel = requestAiHint({ state, ...position }, receive)
    const active = TestWorker.instances.at(-1)!
    cancel()
    expect(active.terminate).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
    requestAiHint({ state, ...position }, receive)
    vi.advanceTimersByTime(AI_TIMEOUT_MS)
    expect(receive).toHaveBeenCalledExactlyOnceWith(null)
    requestAiHint({ state, ...position }, receive)
    const worker = TestWorker.instances.at(-1)!
    worker.onmessage?.({ data: { id: worker.postMessage.mock.lastCall![0].id, ok: true, purpose: 'hint', hint, ...position } })
    expect(receive).toHaveBeenLastCalledWith(hint)
  })
})
