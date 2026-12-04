import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { FlatBoard } from '@/components/FlatBoard'
import { Panel } from '@/components/Panel'
import { resultTitle } from '@/components/matchText'
import type { FinishedMatch } from '@/game/matchStorage'
import { formatPoint } from '@/game/notation'
import { explainReplayMove, replayMoves } from '@/game/replay'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'

export function MatchReview() {
  const lastFinished = useGame((state) => state.lastFinished)
  const finishedOnBoard = useGame((state) => state.status !== 'playing')
  const fromResult = useLocation().state?.fromResult === true && finishedOnBoard

  return (
    <main className="scene-bg h-svh overflow-auto px-4 py-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-serif text-2xl text-title sm:text-3xl">对局回看</h1>
          <Link
            to={fromResult ? '/play' : '/gomoku'}
            className={buttonClass()}
            onClick={fromResult ? () => useUi.getState().openDialog('result') : undefined}
          >
            {fromResult ? '返回结算' : '返回五子棋'}
          </Link>
        </div>
        {lastFinished ? <MatchReplay key={lastFinished.endedAt} match={lastFinished} /> : (
          <Panel className="p-4">
            <p>先完成一局五子棋，就能在这里回看每一步。</p>
            <Link to="/play" className={buttonClass('primary', 'mt-3')}>回到棋盘</Link>
          </Panel>
        )}
      </div>
    </main>
  )
}

function MatchReplay({ match }: { match: FinishedMatch }) {
  const { game, config } = match
  const total = game.moves.length
  const [step, setStep] = useState(total)
  const positions = useMemo(() => replayMoves(game.moves), [game.moves])
  const position = positions?.[step] ?? game
  const before = positions?.[step - 1]
  const detail = before ? explainReplayMove(before, position) : null
  const move = position.moves.at(-1)
  const moveText = move ? `${move.player === 'black' ? '黑棋' : '白棋'} ${formatPoint(move.point)}` : '空盘，黑棋先下'

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,20rem)] short:grid-cols-[minmax(0,1fr)_minmax(14rem,19rem)]">
      <div className="grid h-[min(68svh,39rem)] min-w-0 place-items-center short:h-[calc(100svh-5.5rem)]">
        <FlatBoard moves={position.moves} winLines={position.winLines} hintPoints={detail?.points} />
      </div>
      <Panel className="min-w-0 p-4">
        <h2 className="font-serif text-xl text-title">{resultTitle(game.status, game.winner, config)}</h2>
        <div role="status" className="mt-2 min-h-16 space-y-1">
          <p className="text-sm tabular-nums text-muted">第 {step} / {total} 手 · {moveText}</p>
          {detail ? <p className="text-sm leading-6 text-body">{detail.text}</p> : null}
        </div>
        <div aria-label="回看控制" className="grid grid-cols-2 gap-2">
          <Button onClick={() => setStep(0)} disabled={step === 0}>开局</Button>
          <Button onClick={() => setStep(total)} disabled={step === total}>终局</Button>
          <Button onClick={() => setStep(step - 1)} disabled={step === 0}>上一步</Button>
          <Button onClick={() => setStep(step + 1)} disabled={step === total}>下一步</Button>
        </div>
        <ol aria-label="全部着法" className="mt-3 grid max-h-[34svh] grid-cols-2 gap-1 overflow-auto pr-1">
          {game.moves.map((played, index) => (
            <li key={index}>
              <Button
                variant={step === index + 1 ? 'primary' : 'secondary'}
                aria-current={step === index + 1 ? 'step' : undefined}
                className="w-full justify-start px-2 tabular-nums"
                onClick={() => setStep(index + 1)}
              >
                {index + 1}. {played.player === 'black' ? '黑' : '白'} {formatPoint(played.point)}
              </Button>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  )
}
