import { sideName } from '@/components/matchText'
import type { Player } from '@/game/types'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useReducedMotion } from '@/utils/motion'
import { cn } from '@/utils/format'

export function PlayerCard({ player }: { player: Player }) {
  const status = useGame((state) => state.status)
  const winner = useGame((state) => state.winner)
  const current = useGame((state) => state.currentPlayer)
  const config = useGame((state) => state.config)
  const count = useGame((state) => state.moves.filter((move) => move.player === player).length)
  const active = status === 'playing' && current === player
  const thinking = active && config.mode === 'ai' && player !== config.human
  const victorious = status === 'won' && winner === player
  const drawn = status === 'draw'
  const reduced = useReducedMotion()
  const simple = useSettings((state) => state.presentation === 'simple')
  const animated = !reduced && !simple
  const aiSide = config.mode === 'ai' && player !== config.human

  return (
    <div
      className={cn(
        'flex min-h-11 min-w-0 items-center gap-2 rounded-2xl border px-2 py-1.5 transition duration-300 sm:px-3',
        active ? 'border-accent bg-accent/10' : 'border-panel-line bg-panel',
        active && animated && 'shadow-[0_0_22px_rgb(251_191_36_/_0.28)]',
        thinking && animated && 'think-card',
      )}
    >
      <span
        className={cn(
          'size-4 shrink-0 rounded-full',
          player === 'black' ? 'bg-neutral-950 ring-1 ring-white/50' : 'bg-[#f1eee6] ring-1 ring-black/10',
        )}
        aria-hidden="true"
      />
      <span className="truncate text-sm text-title">{sideName(player, config)}</span>
      <span className="text-sm text-muted tabular-nums">{count}</span>
      {thinking ? (
        !animated ? (
          <span className="hidden text-xs text-accent sm:inline">思考中</span>
        ) : (
          <span className="think-dots hidden sm:inline-flex" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )
      ) : null}
      {active && !aiSide ? <span className="hidden text-xs text-accent sm:inline">落子中</span> : null}
      {victorious ? <span className="text-xs text-accent">胜</span> : null}
      {drawn ? <span className="text-xs text-muted">和</span> : null}
    </div>
  )
}
