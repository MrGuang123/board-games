import { AI_TIMEOUT_MS } from '@/content/ai'
import { chooseMedium } from '@/ai/heuristic'
import type { GomokuHint } from '@/ai/hint'
import type { AiLevel, GameState, Point } from '@/game/types'
import type { AiRequest, AiResponse, ChooseMoveStats, HintPosition } from '@/ai/types'

export type AiMoveResult = { point: Point; stats: ChooseMoveStats }

type Pending = {
  message: AiRequest
  receive: (reply: AiResponse | null, reason?: string) => void
}

let worker: Worker | null = null
let sequence = 0
let pending: Pending | null = null
let timer = 0

function clearTimer() {
  if (timer === 0) return
  window.clearTimeout(timer)
  timer = 0
}

function destroyWorker() {
  worker?.terminate()
  worker = null
}

function spawnWorker(): Worker {
  const next = new Worker(new URL('../ai/worker.ts', import.meta.url), { type: 'module' })
  next.onmessage = ({ data }: MessageEvent<AiResponse>) => {
    const current = pending
    if (worker !== next || !current || data?.id !== current.message.id) return
    if (!data.ok) finish(current, null, data.error)
    else if (data.purpose !== current.message.purpose) finish(current, null, 'unexpected response')
    else finish(current, data)
  }
  next.onerror = next.onmessageerror = () => {
    if (worker === next && pending) finish(pending, null, 'worker')
  }
  worker = next
  return next
}

function finish(current: Pending, reply: AiResponse | null, reason?: string) {
  if (pending !== current) return
  pending = null
  clearTimer()
  if (!reply) destroyWorker()
  current.receive(reply, reason)
}

function request(current: Pending): () => void {
  if (pending) destroyWorker()
  clearTimer()
  pending = current
  try {
    const active = worker ?? spawnWorker()
    timer = window.setTimeout(() => finish(current, null, 'timeout'), AI_TIMEOUT_MS)
    active.postMessage(current.message)
  } catch {
    finish(current, null, 'worker unavailable')
  }
  return () => {
    if (pending !== current) return
    pending = null
    clearTimer()
    destroyWorker()
  }
}

export function requestAiMove(
  input: { state: GameState; level: AiLevel; seed: number },
  onResult: (result: AiMoveResult) => void,
): () => void {
  return request({
    message: { id: ++sequence, purpose: 'move', ...input },
    receive: (reply, reason) => {
      if (reply?.ok && reply.purpose === 'move') {
        onResult({ point: reply.point, stats: reply.stats })
      } else {
        console.error('AI 计算失败，改用中等难度', reason)
        onResult(chooseMedium({ state: input.state, seed: input.seed }))
      }
    },
  })
}

export function requestAiHint(
  input: { state: GameState } & HintPosition,
  onResult: (hint: GomokuHint | null) => void,
): () => void {
  if (pending?.message.purpose === 'move') {
    onResult(null)
    return () => undefined
  }
  return request({
    message: { id: ++sequence, purpose: 'hint', ...input },
    receive: (reply) => onResult(reply?.ok && reply.purpose === 'hint'
      && reply.matchId === input.matchId && reply.version === input.version ? reply.hint : null),
  })
}
