import { useLayoutEffect, useState } from 'react'
import type { RequestBoardHint } from '@/utils/boardAiClient'

type HintState<Hint> = { version: number } & (
  | { level: 0; status: 'loading' | 'error'; result: null }
  | { level: 1 | 2 | 3; status: 'ready'; result: Hint }
)

const IDLE = { level: 0, status: 'idle', result: null } as const

type Input<State, Hint> = {
  eligible: boolean
  version: number
  currentPlayerGame: (version: number) => State | null
  requestHint: RequestBoardHint<State, Hint>
  validate: (game: State, hint: Hint) => boolean
}

export function useBoardHint<State, Hint>({ eligible, version, currentPlayerGame, requestHint, validate }: Input<State, Hint>) {
  const [state, setState] = useState<HintState<Hint> | null>(null)
  const hint = eligible && state?.version === version ? state : IDLE

  useLayoutEffect(() => {
    if (!eligible || hint.status !== 'loading') return
    const game = currentPlayerGame(version)
    if (!game) return

    let active = true
    const cancel = requestHint({ state: game, version }, (result) => {
      if (!active || currentPlayerGame(version) !== game) return
      if (result && validate(game, result)) {
        setState({ version, status: 'ready', level: 1, result })
      } else {
        setState({ version, status: 'error', level: 0, result: null })
      }
    })
    return () => {
      active = false
      cancel()
    }
  }, [eligible, hint.status, currentPlayerGame, requestHint, validate, version])

  function advance() {
    if (!eligible || !currentPlayerGame(version)) return
    setState((previous) => {
      if (previous?.version === version) {
        if (previous.status === 'loading' || previous.level === 3) return previous
        if (previous.status === 'ready') return { ...previous, level: previous.level === 1 ? 2 : 3 }
      }
      return { version, status: 'loading', level: 0, result: null }
    })
  }

  return { ...hint, advance }
}
