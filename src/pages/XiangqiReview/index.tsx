import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { Panel } from '@/components/Panel'
import { XiangqiBoard, type XiangqiMark } from '@/components/XiangqiBoard'
import { XiangqiNotation } from '@/components/XiangqiNotation'
import { findGeneral } from '@/xiangqi/board'
import { listNotations } from '@/xiangqi/notation'
import { opponent, replayTo } from '@/xiangqi/rules'
import { matchLabel, matchMoveText, matchSideLabel, matchTurnText, resultReasonText, squareLabelAt } from '@/xiangqi/text'
import { useXiangqi } from '@/stores/xiangqi'
import type { Square } from '@/xiangqi/types'
import '../desk.css'

export function XiangqiReview() {
  const finished = useXiangqi((state) => state.lastFinished)
  const total = finished?.moves.length ?? 0
  const [index, setIndex] = useState(total)
  const [flipped, setFlipped] = useState(false)
  const [focus, setFocus] = useState<Square>({ file: 4, rank: 9 })
  const moves = finished?.moves
  const state = useMemo(() => (moves ? replayTo(moves, index) : null), [moves, index])
  const notes = useMemo(() => listNotations(moves ?? []), [moves])
  useEffect(() => { document.title = '象棋回看' }, [])

  if (!finished) {
    return (
      <main className="game-entry--xiangqi scene-bg grid h-svh place-items-center px-4">
        <div className="max-w-md space-y-3 text-center">
          <h1 className="font-serif text-3xl text-title">还没有下完的象棋</h1>
          <p className="leading-7">下完一局后，可以在这里从开头看到最后。</p>
          <Link to="/xiangqi" className={buttonClass('primary')}>回象棋</Link>
        </div>
      </main>
    )
  }

  if (!state) {
    return (
      <main className="game-entry--xiangqi scene-bg grid h-svh place-items-center px-4">
        <div className="max-w-md space-y-3 text-center">
          <p>这盘棋谱读不了。</p>
          <Link to="/xiangqi" className={buttonClass('primary')}>返回象棋</Link>
        </div>
      </main>
    )
  }
  const config = finished.config
  const current = index > 0 ? state.moves[index - 1] : null
  const notation = notes[index - 1]?.line
  const marks: Array<{ square: Square, mark: XiangqiMark }> = [{ square: focus, mark: 'keyboard-focus' }]
  if (current) marks.push({ square: current.from, mark: 'last-origin' }, { square: current.to, mark: 'last-destination' })
  if (state.inCheck) {
    const general = findGeneral(state.board, state.turn)
    if (general) marks.push({ square: general, mark: 'in-check' })
  }

  return (
    <main className="desk game-entry--xiangqi">
      <div className="desk-board">
        <XiangqiBoard
          board={state.board}
          flipped={flipped}
          marks={marks}
          focus={focus}
          labelFor={(square) => squareLabelAt(state, square, flipped)}
          onFocus={setFocus}
          onActivate={() => undefined}
          onCancel={() => undefined}
          operable={false}
        />
      </div>
      <aside className="desk-panel">
        <div className="flex flex-wrap gap-2">
          <Link to="/xiangqi" className={buttonClass()}>返回象棋</Link>
          <button type="button" className={buttonClass('ghost')} aria-pressed={flipped} onClick={() => setFlipped((value) => !value)}>翻转棋盘</button>
        </div>
        <Panel className="space-y-2 p-3 text-sm leading-6">
          <h1 className="font-serif text-2xl text-title">回看本局</h1>
          {config.mode === 'ai' ? (
            <>
              <p>{matchLabel(config)}</p>
              <p>{matchSideLabel(config.human, config)} 对 {matchSideLabel(opponent(config.human), config)}</p>
            </>
          ) : null}
          <p>第 {index} / {total} 着</p>
          <p>{current && notation ? matchMoveText(current.side, notation, config) : '这是开局。'}</p>
          <p>{matchTurnText(state, config)}</p>
          {state.status !== 'playing' && config.mode === 'ai' ? <p>{resultReasonText(state, config)}</p> : null}
          <p className="text-muted">规则：家庭对弈</p>
        </Panel>
        <div className="desk-actions">
          <Button disabled={index === 0} onClick={() => setIndex(0)}>开局</Button>
          <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>上一步</Button>
          <Button disabled={index >= total} onClick={() => setIndex(index + 1)}>下一步</Button>
          <Button disabled={index >= total} onClick={() => setIndex(total)}>终局</Button>
          <Link to="/xiangqi/play" className={buttonClass()}>回到棋盘</Link>
        </div>
        <div className="desk-more">
          <XiangqiNotation moves={finished.moves} index={index} onSelect={setIndex} />
        </div>
      </aside>
    </main>
  )
}
