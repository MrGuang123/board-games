import { CHECKERS_AI_LEVEL_LABELS, type CheckersAiLevel } from '@/checkers/match'
import type { Side } from '@/checkers/types'
import { useCheckers } from '@/stores/checkers'
import { useCheckersSettings } from '@/stores/checkersSettings'
import { unlockAudio } from '@/utils/sound'
import { MatchSetup, type BoardMatchSetupProps } from '.'

const LEVELS: CheckersAiLevel[] = ['beginner', 'intermediate', 'advanced']
const LEVEL_OPTIONS = LEVELS.map((value) => ({ value, label: CHECKERS_AI_LEVEL_LABELS[value] }))
const SIDES: { value: Side; label: string }[] = [
  { value: 'coral', label: '珊瑚先手' },
  { value: 'jade', label: '翡翠后手' },
]

export function CheckersNewMatch({ inProgress, onClose, onStart }: BoardMatchSetupProps) {
  const initial = useCheckers((state) => state.preferences)

  return (
    <MatchSetup
      inProgress={inProgress}
      onClose={onClose}
      initial={initial}
      levels={LEVEL_OPTIONS}
      sides={SIDES}
      onStart={(config) => {
        if (useCheckersSettings.getState().sound) unlockAudio()
        useCheckers.getState().startNew(config)
        onClose()
        onStart?.()
      }}
    />
  )
}
