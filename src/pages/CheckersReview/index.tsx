import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { CheckersBoard } from '@/components/CheckersBoard'
import { Panel } from '@/components/Panel'
import { createGame, opponent, playCount, replayFrom } from '@/checkers/rules'
import { viewMatch } from '@/checkers/study'
import { describeMove, holeLabel, matchLabel, matchSideName, passText, resultText, sideLabel, turnText } from '@/checkers/text'
import type { PlayEvent } from '@/checkers/types'
import { useCheckers } from '@/stores/checkers'
import { useCheckersReducedMotion } from '@/stores/checkersSettings'
import '../desk.css'

export function CheckersReview() {
  const finished = useCheckers((state) => state.lastFinished)
  const total = finished ? playCount(finished.events) : 0
  const [index, setIndex] = useState(total)
  const [hop, setHop] = useState<number | null>(null)
  const reduced = useCheckersReducedMotion()
  useEffect(() => { document.title = '跳棋回看' }, [])

  if (!finished) {
    return (
      <main className="game-entry--checkers scene-bg grid h-svh place-items-center px-4">
        <div className="max-w-md space-y-3 text-center">
          <h1 className="font-serif text-3xl text-title">还没有下完的跳棋</h1>
          <Link to="/checkers" className={buttonClass('primary')}>回跳棋</Link>
        </div>
      </main>
    )
  }

  const view = viewMatch(finished.first, finished.events, index, hop)
  const plays = finished.events.filter((event): event is PlayEvent => event.type === 'play')
  const current = index > 0 ? plays[index - 1] : null
  const hopMax = current?.move.kind === 'jump' ? current.move.path.length : 0
  const state = view?.state ?? replayFrom(createGame(finished.first), finished.events)
  if (!state) {
    return (
      <main className="game-entry--checkers scene-bg grid h-svh place-items-center px-4">
        <div className="max-w-md space-y-3 text-center">
          <p>这盘棋谱读不了。</p>
          <Link to="/checkers" className={buttonClass('primary')}>返回跳棋</Link>
        </div>
      </main>
    )
  }
  const full = replayFrom(createGame(finished.first), finished.events)

  return (
    <main className="desk game-entry--checkers">
      <div className="desk-board">
        <CheckersBoard
          occupants={state.occupants}
          turn={null}
          marks={current ? [
            { id: current.move.from, mark: 'last-origin' },
            { id: current.move.kind === 'step' ? current.move.to : current.move.path[Math.max(0, (hop ?? current.move.path.length) - 1)] ?? current.move.from, mark: 'last-end' },
          ] : []}
          route={view?.route ?? []}
          focusId={current?.move.from ?? 'q0r0'}
          onFocus={() => undefined}
          onActivate={() => undefined}
          onCancel={() => undefined}
          labelFor={(id) => holeLabel(id, state.occupants[id] ?? null)}
          reducedMotion={reduced}
          operable={false}
        />
      </div>
      <aside className="desk-panel">
        <Link to="/checkers" className={buttonClass()}>返回跳棋</Link>
        <Panel className="space-y-2 p-3 text-sm leading-6">
          <h1 className="font-serif text-2xl text-title">回看本局</h1>
          <p>{matchLabel(finished.config)}</p>
          {finished.config.mode === 'ai' ? (
            <p>{matchSideName(finished.config.human, finished.config)} 对 {matchSideName(opponent(finished.config.human), finished.config)}</p>
          ) : null}
          <p>先手 {sideLabel(finished.first)}，第 {index} / {total} 手</p>
          <p>{current ? describeMove(current.side, current.move, finished.config) : '这是开局。'}</p>
          {hop === null && state.passed ? <p>{passText(state.passed, finished.config)}</p> : null}
          {index === total && full ? (
            <>
              {finished.config.mode === 'ai' ? <p>{turnText(full, finished.config)}</p> : null}
              <p>{resultText(full)}</p>
            </>
          ) : null}
        </Panel>
        <div className="desk-actions">
          <Button disabled={index === 0} onClick={() => { setIndex(0); setHop(null) }}>开局</Button>
          <Button disabled={index === 0} onClick={() => { setIndex(index - 1); setHop(null) }}>上一步</Button>
          <Button disabled={index >= total} onClick={() => { setIndex(index + 1); setHop(null) }}>下一步</Button>
          <Button disabled={index >= total} onClick={() => { setIndex(total); setHop(null) }}>终局</Button>
          <Button disabled={hopMax < 2} onClick={() => setHop(Math.max(0, (hop ?? hopMax) - 1))}>上一跳</Button>
          <Button disabled={hopMax < 2 || hop === null} onClick={() => setHop(hop !== null && hop + 1 >= hopMax ? null : (hop ?? 0) + 1)}>下一跳</Button>
          <Link to="/checkers/play" className={buttonClass()}>回到棋盘</Link>
        </div>
        <ol className="desk-more space-y-1" aria-label="全部着法">
          {plays.map((play, ply) => (
            <li key={`${play.move.from}-${ply}`}>
              <Button
                variant={index === ply + 1 ? 'primary' : 'secondary'}
                className="w-full justify-start"
                aria-current={index === ply + 1 ? 'step' : undefined}
                onClick={() => { setIndex(ply + 1); setHop(null) }}
              >
                {ply + 1}. {describeMove(play.side, play.move, finished.config)}
              </Button>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  )
}
