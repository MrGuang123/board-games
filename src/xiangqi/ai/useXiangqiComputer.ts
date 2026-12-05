import { useLayoutEffect, useState } from 'react'
import { useXiangqi } from '@/stores/xiangqi'
import { createBoardAiClient } from '@/utils/boardAiClient'
import type { XiangqiHint } from '@/xiangqi/ai/hint'
import { isXiangqiComputerTurn, type XiangqiAiLevel } from '@/xiangqi/match'
import { iterateLegalMoves } from '@/xiangqi/rules'
import type { XiangqiState } from '@/xiangqi/types'

function createXiangqiAiClient() {
  return createBoardAiClient<XiangqiState, XiangqiAiLevel, XiangqiHint>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    iterateLegalMoves,
  )
}

export function useXiangqiComputer(paused: boolean) {
  const game = useXiangqi((state) => state.game)
  const config = useXiangqi((state) => state.config)
  const version = useXiangqi((state) => state.version)
  const [client] = useState(createXiangqiAiClient)
  const [failedVersion, setFailedVersion] = useState<number | null>(null)
  const computerTurn = isXiangqiComputerTurn(game, config)
  const failed = computerTurn && failedVersion === version

  useLayoutEffect(() => () => client.dispose(), [client])

  useLayoutEffect(() => {
    if (!game || config.mode !== 'ai' || !computerTurn || paused || failed) return
    const input = { state: game, level: config.level, version, seed: Math.floor(Math.random() * 0x7fffffff) }

    return client.request(input, (move) => {
      const current = useXiangqi.getState()
      if (current.game !== game || current.version !== version) return true
      return current.confirmComputer(move, version)
    }, () => {
      const current = useXiangqi.getState()
      if (current.game === game && current.version === version) setFailedVersion(version)
    })
  }, [client, computerTurn, config, failed, game, paused, version])

  return { thinking: computerTurn && !paused && !failed, failed, retry: () => setFailedVersion(null), requestHint: client.requestHint }
}
