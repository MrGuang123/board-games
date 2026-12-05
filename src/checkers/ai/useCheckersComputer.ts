import { useLayoutEffect, useState } from 'react'
import { createCheckersAiClient } from '@/checkers/ai/client'
import { isCheckersComputerTurn } from '@/checkers/match'
import { useCheckers } from '@/stores/checkers'

export function useCheckersComputer(paused: boolean) {
  const game = useCheckers((state) => state.game)
  const config = useCheckers((state) => state.config)
  const version = useCheckers((state) => state.version)
  const [client] = useState(createCheckersAiClient)
  const [failedVersion, setFailedVersion] = useState<number | null>(null)
  const computerTurn = isCheckersComputerTurn(game, config)
  const failed = computerTurn && failedVersion === version

  useLayoutEffect(() => () => client.dispose(), [client])

  useLayoutEffect(() => {
    if (!game || config.mode !== 'ai' || !computerTurn || paused || failed) return
    const input = { state: game, level: config.level, version, seed: Math.floor(Math.random() * 0x7fffffff) }

    return client.request(input, (move) => {
      const current = useCheckers.getState()
      if (current.game !== game || current.version !== version) return true
      return current.confirmComputer(move, version)
    }, () => {
      const current = useCheckers.getState()
      if (current.game === game && current.version === version) setFailedVersion(version)
    })
  }, [client, computerTurn, config, failed, game, paused, version])

  return { thinking: computerTurn && !paused && !failed, failed, retry: () => setFailedVersion(null), requestHint: client.requestHint }
}
