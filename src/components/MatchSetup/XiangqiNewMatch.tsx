import { useXiangqi } from '@/stores/xiangqi'
import { useXiangqiSettings } from '@/stores/xiangqiSettings'
import { unlockAudio } from '@/utils/sound'
import { XIANGQI_AI_LEVEL_LABELS, type XiangqiAiLevel } from '@/xiangqi/match'
import type { Side } from '@/xiangqi/types'
import { MatchSetup, type BoardMatchSetupProps } from '.'

const LEVELS: XiangqiAiLevel[] = ['beginner', 'intermediate', 'advanced']
const LEVEL_OPTIONS = LEVELS.map((value) => ({ value, label: XIANGQI_AI_LEVEL_LABELS[value] }))
const SIDES: { value: Side; label: string }[] = [
  { value: 'red', label: '执红先手' },
  { value: 'black', label: '执黑后手' },
]

export function XiangqiNewMatch({ inProgress, onClose, onStart }: BoardMatchSetupProps) {
  const initial = useXiangqi((state) => state.preferences)

  return (
    <MatchSetup
      inProgress={inProgress}
      onClose={onClose}
      initial={initial}
      levels={LEVEL_OPTIONS}
      sides={SIDES}
      note="规则：家庭对弈"
      onStart={(config) => {
        if (useXiangqiSettings.getState().sound) unlockAudio()
        useXiangqi.getState().startNew(config)
        onClose()
        onStart?.()
      }}
    />
  )
}
