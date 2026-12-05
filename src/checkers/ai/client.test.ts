import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCheckersAiClient } from '@/checkers/ai/client'
import type { CheckersAiRequest, CheckersAiResponse, CheckersHintRequest, CheckersHintResponse } from '@/checkers/ai/protocol'
import { applyMove, createGame, legalMoves } from '@/checkers/rules'

class StubWorker {
  static instances: StubWorker[] = []

  onmessage: ((event: { data: CheckersAiResponse | CheckersHintResponse }) => void) | null = null
  onerror: (() => void) | null = null
  onmessageerror: (() => void) | null = null
  postMessage = vi.fn<(message: CheckersAiRequest | CheckersHintRequest) => void>()
  terminate = vi.fn()

  constructor() {
    StubWorker.instances.push(this)
  }

  reply(move: CheckersAiResponse['move']) {
    const { id, version } = this.postMessage.mock.lastCall![0]
    this.onmessage?.({ data: { id, version, move } })
  }
}

describe('跳棋电脑回合', () => {
  const game = createGame()
  const input = { state: game, level: 'beginner' as const, version: 1, seed: 4 }
  const move = legalMoves(game)[0]

  beforeEach(() => {
    vi.useFakeTimers()
    StubWorker.instances = []
    vi.stubGlobal('Worker', StubWorker)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('按请求编号和版本收结果，重复回包只提交一次，下一回合复用 Worker', () => {
    const client = createCheckersAiClient()
    const accept = vi.fn(() => true)
    const fail = vi.fn()
    expect(StubWorker.instances).toHaveLength(0)

    client.request(input, accept, fail)
    const worker = StubWorker.instances[0]
    const previous = worker.postMessage.mock.lastCall![0]
    const reply = worker.onmessage!
    reply({ data: { id: previous.id, version: input.version + 1, move } })
    expect(accept).not.toHaveBeenCalled()
    worker.reply(move)
    reply({ data: { id: previous.id, version: input.version, move } })
    expect(accept).toHaveBeenCalledExactlyOnceWith(move)
    expect(fail).not.toHaveBeenCalled()

    client.request({ ...input, version: 2 }, accept, fail)
    expect(StubWorker.instances).toHaveLength(1)
    worker.onmessage?.({ data: { id: previous.id, version: 2, move } })
    expect(accept).toHaveBeenCalledTimes(1)
    client.dispose()
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  })

  it('取消后忽略上一局结果，新的电脑回合仍可提交', () => {
    const client = createCheckersAiClient()
    const accept = vi.fn(() => true)
    const fail = vi.fn()
    const cancel = client.request(input, accept, fail)
    const first = StubWorker.instances[0]
    const { id, version } = first.postMessage.mock.lastCall![0]
    const lateReply = first.onmessage!
    cancel()
    client.request({ ...input, version: 2 }, accept, fail)
    lateReply({ data: { id, version, move } })
    expect(first.terminate).toHaveBeenCalledTimes(1)
    expect(accept).not.toHaveBeenCalled()

    StubWorker.instances[1].reply(move)
    expect(accept).toHaveBeenCalledExactlyOnceWith(move)
    expect(fail).not.toHaveBeenCalled()
    client.dispose()
  })

  it.each(['不可用', '超时', '非法着法'])('Worker %s时能补一手合法着法', (reason) => {
    if (reason === '不可用') vi.stubGlobal('Worker', undefined)
    const client = createCheckersAiClient()
    const accepted = vi.fn()
    const fail = vi.fn()
    client.request(input, (candidate) => {
      if (!applyMove(game, candidate).ok) return false
      accepted(candidate)
      return true
    }, fail)
    if (reason === '非法着法') StubWorker.instances[0].reply({ kind: 'step', from: 'q0r0', to: 'q7r7' })
    vi.advanceTimersByTime(1501)
    expect(accepted).toHaveBeenCalledTimes(1)
    expect(fail).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
    client.dispose()
  })

  it('兜底失败后清理请求并允许重试', () => {
    const client = createCheckersAiClient()
    const fail = vi.fn()
    client.request(input, () => false, fail)
    StubWorker.instances[0].onerror?.()
    vi.runAllTimers()
    expect(fail).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)

    const accept = vi.fn(() => true)
    client.request(input, accept, fail)
    StubWorker.instances[1].reply(move)
    expect(accept).toHaveBeenCalledExactlyOnceWith(move)
    client.dispose()
  })

  it('核对提示的用途和局面版本，下一次电脑走子复用同一 Worker', () => {
    const client = createCheckersAiClient()
    const receive = vi.fn()
    client.requestHint({ state: game, version: 1 }, receive)
    const worker = StubWorker.instances[0]
    const request = worker.postMessage.mock.lastCall![0]
    expect(request).toMatchObject({ purpose: 'hint', version: 1 })
    const hint = { move, kind: 'suggestion' } as const
    const reply = worker.onmessage!
    reply({ data: { id: request.id, version: 2, purpose: 'hint', hint } })
    expect(receive).not.toHaveBeenCalled()
    reply({ data: { id: request.id, version: 1, purpose: 'hint', hint } })
    reply({ data: { id: request.id, version: 1, purpose: 'hint', hint } })
    expect(receive).toHaveBeenCalledExactlyOnceWith(hint)

    const accept = vi.fn(() => true)
    client.request({ ...input, version: 2 }, accept, vi.fn())
    expect(StubWorker.instances).toHaveLength(1)
    worker.reply(move)
    expect(accept).toHaveBeenCalledExactlyOnceWith(move)
    client.dispose()
  })

  it('电脑应手优先于提示，已取消的提示回包无法提交', () => {
    const client = createCheckersAiClient()
    const receive = vi.fn()
    const stop = client.requestHint({ state: game, version: 1 }, receive)
    const first = StubWorker.instances[0]
    const { id, version } = first.postMessage.mock.lastCall![0]
    const lateReply = first.onmessage!
    const accept = vi.fn(() => true)
    client.request({ ...input, version: 2 }, accept, vi.fn())
    expect(first.terminate).toHaveBeenCalledOnce()
    stop()
    lateReply({ data: { id, version, purpose: 'hint', hint: { move, kind: 'suggestion' } } })
    expect(receive).not.toHaveBeenCalled()

    const second = StubWorker.instances[1]
    client.requestHint({ state: game, version: 2 }, receive)
    expect(receive).toHaveBeenCalledExactlyOnceWith(null)
    expect(second.terminate).not.toHaveBeenCalled()
    second.reply(move)
    expect(accept).toHaveBeenCalledExactlyOnceWith(move)
    client.dispose()
  })

  it('提示超时后可重新请求，且超时不产生普通走法', () => {
    const client = createCheckersAiClient()
    const receive = vi.fn()
    client.requestHint({ state: game, version: 1 }, receive)
    vi.runAllTimers()
    expect(receive).toHaveBeenCalledExactlyOnceWith(null)
    expect(StubWorker.instances[0].terminate).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)

    client.requestHint({ state: game, version: 1 }, receive)
    const worker = StubWorker.instances[1]
    const hint = { move, kind: 'suggestion' } as const
    const { id, version } = worker.postMessage.mock.lastCall![0]
    worker.onmessage?.({ data: { id, version, purpose: 'hint', hint } })
    expect(receive).toHaveBeenLastCalledWith(hint)
    client.dispose()
  })
})
