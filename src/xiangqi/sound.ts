import type { Side } from '@/xiangqi/types'
import { useXiangqiSettings } from '@/stores/xiangqiSettings'
import { playEffect, unlockAudio, type SoundName } from '@/utils/sound'

export function playXiangqi(name: SoundName, side: Side = 'red'): void {
  if (!useXiangqiSettings.getState().sound) return
  unlockAudio()
  playEffect(name, side === 'red' ? 'white' : 'black')
}
