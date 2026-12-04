import { useEffect } from 'react'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { useReducedMotion } from '@/utils/motion'

/** Result controls belong to the match, so switching renderers cannot lose a result. */
export function MatchEffects() {
  const status = useGame((state) => state.status)
  const activeDialog = useUi((state) => state.activeDialog)
  const presentation = useSettings((state) => state.presentation)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (status === 'playing') return
    const ui = useUi.getState()
    if (status === 'won') {
      if (reduced || presentation === 'simple') ui.skipWin()
      else if (ui.winStartedAt === null) ui.beginWin(performance.now())
    }
    if (!ui.resultDismissed && activeDialog === null) ui.openDialog('result')
  }, [status, activeDialog, presentation, reduced])

  return null
}
