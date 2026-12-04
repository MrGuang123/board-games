import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Coach } from '@/components/Coach'
import { resultTitle } from '@/components/matchText'
import { Modal } from '@/components/Modal'
import { winnerIsAi } from '@/game/match'
import { useGame } from '@/stores/game'
import { beginClear } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { formatDuration } from '@/utils/format'

export function ResultDialog() {
  const navigate = useNavigate()
  const open = useUi((state) => state.activeDialog === 'result')
  const status = useGame((state) => state.status)
  const winner = useGame((state) => state.winner)
  const config = useGame((state) => state.config)
  const moves = useGame((state) => state.moves.length)
  const startedAt = useGame((state) => state.startedAt)
  const endedAt = useGame((state) => state.endedAt)
  const presentation = useSettings((state) => state.presentation)

  const elapsed = startedAt !== null && endedAt !== null ? Math.max(0, endedAt - startedAt) : 0
  const title = resultTitle(status, winner, config)
  const stone = status === 'draw' ? 'both' : winner
  const showCoach = winner !== null && presentation !== 'simple'
  const aiWon = winnerIsAi(winner, config)

  function viewBoard() {
    const ui = useUi.getState()
    ui.skipWin()
    ui.dismissResult()
  }

  return (
    <Modal
      open={open}
      title={title}
      layout="result"
      onClose={viewBoard}
      media={showCoach
        ? <div className="mb-2"><Coach event={aiWon ? 'encourage' : 'celebrate'} speaker={winner ?? 'black'} text={aiWon ? '回看关键一步，再试一局。' : undefined} /></div>
        : <OutcomeStone kind={stone} />}
    >
      <p className="tabular-nums text-muted">
        共 {moves} 手 · 用时 {formatDuration(elapsed)}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="primary" onClick={beginClear}>
          再来一局
        </Button>
        <Button onClick={() => useUi.getState().openDialog('newGame')}>调整模式</Button>
        <Button onClick={viewBoard}>查看棋盘</Button>
        <Button onClick={() => {
          viewBoard()
          navigate('/review', { state: { fromResult: true } })
        }}>
          回看本局
        </Button>
      </div>
    </Modal>
  )
}

function OutcomeStone({ kind }: { kind: 'black' | 'white' | 'both' | null }) {
  if (kind === 'both') {
    return (
      <div className="mb-4 flex items-center gap-2" aria-hidden="true">
        <span className="size-10 rounded-full bg-neutral-950 ring-1 ring-white/40" />
        <span className="size-10 rounded-full bg-[#f1eee6]" />
      </div>
    )
  }
  return (
    <div
      className={
        kind === 'white'
          ? 'mb-4 size-14 rounded-full bg-[#f1eee6] shadow-[inset_0_-6px_10px_rgb(0_0_0_/_0.08)]'
          : 'mb-4 size-14 rounded-full bg-neutral-950 ring-1 ring-white/30 shadow-[inset_0_-8px_12px_rgb(255_255_255_/_0.08)]'
      }
      aria-hidden="true"
    />
  )
}
