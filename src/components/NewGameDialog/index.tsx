import { useLocation, useNavigate } from 'react-router-dom'
import { MatchSetup } from '@/components/MatchSetup'
import { GOMOKU_AI_LEVEL_LABELS } from '@/components/matchText'
import type { AiLevel, Player } from '@/game/types'
import { useGame } from '@/stores/game'
import { requestNewGame } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'

const LEVELS: AiLevel[] = ['easy', 'medium', 'hard']
const LEVEL_OPTIONS = LEVELS.map((value) => ({ value, label: GOMOKU_AI_LEVEL_LABELS[value] }))
const SIDES: { value: Player; label: string }[] = [
  { value: 'black', label: '执黑先手' },
  { value: 'white', label: '执白后手' },
]

export function NewGameDialog() {
  const open = useUi((state) => state.activeDialog === 'newGame')
  if (!open) return null
  return <NewGameForm />
}

function NewGameForm() {
  const saved = useSettings((state) => state.lastMatchConfig)
  const inProgress = useGame((state) => state.status === 'playing' && state.moves.length > 0)
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <MatchSetup
      initial={saved.mode === 'ai' ? saved : { mode: saved.mode, level: 'medium', human: 'black' }}
      levels={LEVEL_OPTIONS}
      sides={SIDES}
      inProgress={inProgress}
      onClose={() => useUi.getState().closeDialog()}
      onStart={(config) => {
        requestNewGame(config)
        if (location.pathname !== '/play') navigate('/play')
      }}
    />
  )
}
