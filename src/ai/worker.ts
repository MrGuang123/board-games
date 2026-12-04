import { chooseMove } from '@/ai/index'
import { LEVELS } from '@/ai/levels'
import type { AiRequest, AiResponse } from '@/ai/types'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<AiRequest>) => void) | null
  postMessage: (message: AiResponse) => void
}

scope.onmessage = (event) => {
  const { id, state, level, seed } = event.data
  try {
    const result = chooseMove({
      state,
      level,
      seed,
      budgetMs: level === 'hard' ? LEVELS.hard.budgetMs : undefined,
    })
    scope.postMessage({ id, ok: true, point: result.point, stats: result.stats })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    scope.postMessage({ id, ok: false, error: message })
  }
}
