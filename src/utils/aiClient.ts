import { AI_TIMEOUT_MS } from '@/content/ai'
import { chooseMedium } from '@/ai/heuristic'
import type { AiLevel, GameState, Point } from '@/game/types'
import type { AiRequest, AiResponse, ChooseMoveStats } from '@/ai/types'

export type AiMoveResult = { point: Point; stats: ChooseMoveStats }

type Pending = {
  id: number
  onResult: (result: AiMoveResult) => void
  state: GameState
  seed: number
  settled: boolean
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
  next.onmessage = (event: MessageEvent<AiResponse>) => {
    const current = pending
    if (worker !== next || !current || event.data.id !== current.id || current.settled) return
    if (!event.data.ok) {
      failRequest(current, event.data.error)
      return
    }
    current.settled = true
    clearTimer()
    pending = null
    current.onResult({ point: event.data.point, stats: event.data.stats })
  }
  next.onerror = () => {
    if (worker === next && pending) failRequest(pending, 'worker')
  }
  worker = next
  return next
}

function failRequest(current: Pending, reason: string) {
  if (pending !== current || current.settled) return
  current.settled = true
  pending = null
  clearTimer()
  destroyWorker()
  console.error('AI 计算失败，改用中等难度', reason)
  const result = chooseMedium({ state: current.state, seed: current.seed })
  current.onResult(result)
}

export function requestAiMove(
  input: { state: GameState; level: AiLevel; seed: number },
  onResult: (result: AiMoveResult) => void,
): () => void {
  const id = ++sequence
  if (pending) {
    pending.settled = true
    destroyWorker()
  }
  clearTimer()
  const current: Pending = { id, onResult, state: input.state, seed: input.seed, settled: false }
  pending = current
  try {
    const active = worker ?? spawnWorker()
    timer = window.setTimeout(() => failRequest(current, 'timeout'), AI_TIMEOUT_MS)
    const message: AiRequest = { id, state: input.state, level: input.level, seed: input.seed }
    active.postMessage(message)
  } catch {
    failRequest(current, 'worker unavailable')
  }
  return () => {
    if (pending !== current) return
    current.settled = true
    pending = null
    clearTimer()
    destroyWorker()
  }
}
