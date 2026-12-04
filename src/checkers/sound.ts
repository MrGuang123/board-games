import { useCheckersSettings } from '@/stores/checkersSettings'
import type { Side } from '@/checkers/types'
import { playEffect, unlockAudio, type SoundName } from '@/utils/sound'

export function playCheckers(name: SoundName, side: Side = 'coral'): void {
  if (!useCheckersSettings.getState().sound) return
  unlockAudio()
  playEffect(name, side === 'jade' ? 'black' : 'white')
}
