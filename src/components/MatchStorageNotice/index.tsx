import { Button } from '@/components/Button'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { cn } from '@/utils/format'

export function MatchStorageNotice({ className }: { className?: string }) {
  const issue = useGame((state) => state.storageIssue)
  if (!issue) return null
  return (
    <div className={cn('pointer-events-auto flex max-w-md flex-wrap items-center gap-2 rounded-xl border border-panel-line bg-ink/90 px-3 py-2 text-sm text-body', className)}>
      <p role="status">
        {issue === 'invalid' ? '部分本机棋局无法恢复。' : '本机存储不可用，刷新后无法继续这一局。'}
      </p>
      {issue === 'invalid' ? (
        <Button onClick={() => useUi.getState().openDialog('newGame')}>开新局</Button>
      ) : null}
    </div>
  )
}
