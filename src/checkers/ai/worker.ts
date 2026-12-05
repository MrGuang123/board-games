import { chooseCheckersMove } from '@/checkers/ai/engine'
import { chooseCheckersHint } from '@/checkers/ai/hint'
import type { CheckersAiRequest, CheckersAiResponse, CheckersHintRequest, CheckersHintResponse } from '@/checkers/ai/protocol'

const scope = self as unknown as {
  onmessage: (event: MessageEvent<CheckersAiRequest | CheckersHintRequest>) => void
  postMessage: (result: CheckersAiResponse | CheckersHintResponse) => void
}

scope.onmessage = ({ data }) => {
  const { id, version, state } = data
  try {
    if (data.purpose === 'hint') {
      scope.postMessage({ id, version, purpose: 'hint', hint: chooseCheckersHint(state) })
    } else {
      scope.postMessage({ id, version, move: chooseCheckersMove(state, data.level, { seed: data.seed }) })
    }
  } catch {
    if (data.purpose === 'hint') scope.postMessage({ id, version, purpose: 'hint', hint: null })
    else scope.postMessage({ id, version, move: null })
  }
}
