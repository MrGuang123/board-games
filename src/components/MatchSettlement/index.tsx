import type { ReactNode } from 'react'
import { formatDuration } from '@/utils/format'

export function MatchSettlement({
  result,
  detail,
  moves,
  elapsed,
  moveLabel = '手',
  children,
}: {
  result: string
  detail?: string | null
  moves: number
  elapsed: number | null
  moveLabel?: string
  children?: ReactNode
}) {
  return (
    <section className="space-y-2 rounded-2xl border border-panel-line bg-panel p-3" aria-label="本局结算">
      <h2 className="font-serif text-2xl text-title">{result}</h2>
      {detail ? <p className="text-sm leading-6">{detail}</p> : null}
      <p className="text-sm tabular-nums text-muted">
        共 {moves} {moveLabel} · 用时 {elapsed === null ? '--:--' : formatDuration(elapsed)}
      </p>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </section>
  )
}
