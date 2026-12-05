import { chooseXiangqiMove } from '@/xiangqi/ai/engine'
import { chooseXiangqiHint, type XiangqiHint } from '@/xiangqi/ai/hint'
import type { XiangqiAiLevel } from '@/xiangqi/match'
import type { Move, XiangqiState } from '@/xiangqi/types'
import type { BoardAiRequest, BoardAiResponse, BoardHintRequest, BoardHintResponse } from '@/utils/boardAiClient'

const scope = self as unknown as {
  onmessage: (event: MessageEvent<BoardAiRequest<XiangqiState, XiangqiAiLevel> | BoardHintRequest<XiangqiState>>) => void
  postMessage: (result: BoardAiResponse<Move> | BoardHintResponse<XiangqiHint>) => void
}

scope.onmessage = ({ data }) => {
  const { id, version, state } = data
  try {
    if (data.purpose === 'hint') {
      scope.postMessage({ id, version, purpose: 'hint', hint: chooseXiangqiHint(state) })
    } else {
      scope.postMessage({ id, version, move: chooseXiangqiMove(state, data.level, { seed: data.seed }) })
    }
  } catch {
    if (data.purpose === 'hint') scope.postMessage({ id, version, purpose: 'hint', hint: null })
    else scope.postMessage({ id, version, move: null })
  }
}
