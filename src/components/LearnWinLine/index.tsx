import { WinRibbon } from '@/components/WinEffect'
import { COLOR } from '@/content/board'
import type { WinLine } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { useReducedMotion } from '@/utils/motion'

export function LearnWinLine({ lines }: { lines: WinLine[] }) {
  const reduced = useReducedMotion()
  const simple = useSettings((state) => state.presentation === 'simple')
  if (lines.length === 0) return null

  return (
    <group>
      {lines.map((line) => (
        <WinRibbon
          key={line.map(({ x, y }) => x + ',' + y).join(':')}
          line={line}
          skipped={reduced || simple}
          color={COLOR.win}
        />
      ))}
    </group>
  )
}
