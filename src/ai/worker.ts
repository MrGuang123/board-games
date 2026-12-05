import { chooseGomokuHint } from '@/ai/hint'
import { chooseMove } from '@/ai/index'
import { LEVELS } from '@/ai/levels'
import type { AiRequest, AiResponse } from '@/ai/types'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<AiRequest>) => void) | null
  postMessage: (message: AiResponse) => void
}

scope.onmessage = ({ data: request }) => {
  const { id, state } = request
  try {
    if (request.purpose === 'hint') {
      const { matchId, version } = request
      scope.postMessage({ id, ok: true, purpose: 'hint', matchId, version, hint: chooseGomokuHint(state) })
      return
    }
    const { level, seed } = request
    const result = chooseMove({
      state,
      level,
      seed,
      budgetMs: level === 'hard' ? LEVELS.hard.budgetMs : undefined,
    })
    scope.postMessage({ id, ok: true, purpose: 'move', point: result.point, stats: result.stats })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    scope.postMessage({ id, ok: false, error: message })
  }
}
