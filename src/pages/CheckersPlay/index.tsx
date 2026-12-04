import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { CheckersBoard, type BoardMark } from '@/components/CheckersBoard'
import { CheckersTools } from '@/components/CheckersTools'
import { MatchSettlement } from '@/components/MatchSettlement'
import { Modal } from '@/components/Modal'
import { Panel } from '@/components/Panel'
import { moveEnd, playCount } from '@/checkers/rules'
import { choices, emptySelection, previewMove, pressHole, retreatHop } from '@/checkers/selection'
import { playCheckers } from '@/checkers/sound'
import { blockedText, campLine, describeMove, holeLabel, passText, resultText, sideLabel, stallText, turnText } from '@/checkers/text'
import { useCheckers } from '@/stores/checkers'
import { useCheckersReducedMotion, useCheckersSettings } from '@/stores/checkersSettings'
import { needsConfirm } from '@/utils/confirm'
import '../desk.css'

export function CheckersPlay() {
  const game = useCheckers((state) => state.game)
  const startedAt = useCheckers((state) => state.startedAt)
  const endedAt = useCheckers((state) => state.endedAt)
  const [selection, setSelection] = useState(emptySelection)
  const [focusId, setFocusId] = useState('q-4r8')
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const reduced = useCheckersReducedMotion()
  const confirmMode = useCheckersSettings((state) => state.confirm)
  const signature = game ? `${game.events.length}:${game.status}:${game.turn}` : 'empty'
  const [tracked, setTracked] = useState(signature)
  if (tracked !== signature) {
    setTracked(signature)
    setSelection(emptySelection)
  }

  useEffect(() => { document.title = '跳棋对局' }, [])
  useEffect(() => {
    if (!useCheckers.getState().game) useCheckers.getState().startNew()
  }, [])

  if (!game) return <main className="desk game-entry--checkers" />

  const optionList = choices(game, selection)
  const ready = previewMove(game, selection)
  const marks: Array<{ id: string, mark: BoardMark }> = []
  if (focusId) marks.push({ id: focusId, mark: 'focus' })
  if (selection.from) marks.push({ id: selection.from, mark: 'selected' })
  for (const option of optionList) marks.push({ id: option.to, mark: option.kind === 'jump' ? 'jump' : 'move' })
  const previewEnd = selection.path.at(-1)
  if (previewEnd) marks.push({ id: previewEnd, mark: 'preview' })
  if (game.lastMove) {
    marks.push({ id: game.lastMove.from, mark: 'last-origin' })
    marks.push({ id: moveEnd(game.lastMove), mark: 'last-end' })
  }
  const route = selection.from ? [selection.from, ...selection.path] : []
  const live = [
    turnText(game),
    game.passed ? passText(game.passed) : null,
    selection.message,
    holeLabel(focusId, game.occupants[focusId] ?? null),
  ].filter(Boolean).join('。')

  const commit = (move: NonNullable<typeof ready>) => {
    const side = game.turn
    if (!useCheckers.getState().confirm(move)) return
    const next = useCheckers.getState().game
    if (next?.status === 'won') playCheckers('win', next.winner ?? side)
    else if (next?.status === 'draw') playCheckers('draw', side)
    else playCheckers('place', side)
  }

  const activate = (id: string, pointerType: string) => {
    if (game.status !== 'playing') {
      setSelection({ ...emptySelection, message: '这局已经结束。' })
      return
    }
    const result = pressHole(game, selection, id, needsConfirm(confirmMode, pointerType))
    if (result.selection.message === '这是对方的棋子。' || result.selection.message === '这一步不能走到这里。' || result.selection.message === '先选自己的一颗棋子。') {
      playCheckers('illegal', game.turn)
    }
    setSelection(result.selection)
    if (result.move) commit(result.move)
  }

  const finish = () => {
    if (ready) commit(ready)
  }

  const undo = () => {
    if (selection.path.length > 0) {
      setSelection(retreatHop(selection))
      return
    }
    if (selection.from) {
      setSelection(emptySelection)
      return
    }
    const before = game.events.length
    useCheckers.getState().undo()
    if ((useCheckers.getState().game?.events.length ?? 0) !== before) playCheckers('undo')
  }

  const restart = () => {
    if (game.status === 'playing' && playCount(game.events) > 0) setConfirmRestart(true)
    else useCheckers.getState().restart()
  }

  return (
    <main className="desk game-entry--checkers">
      <div className="desk-board">
        <CheckersBoard
          occupants={game.occupants}
          turn={game.status === 'playing' ? game.turn : null}
          marks={marks}
          route={route}
          ghost={previewEnd ? { id: previewEnd, side: game.turn } : null}
          focusId={focusId}
          onFocus={setFocusId}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={undo}
          labelFor={(id) => holeLabel(id, game.occupants[id] ?? null)}
          reducedMotion={reduced}
        />
      </div>
      <aside className="desk-panel">
        <p className="sr-only" aria-live="polite">{live}</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/checkers" className={buttonClass('ghost')}>返回跳棋</Link>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('rules')}>玩法说明</button>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('settings')}>设置</button>
        </div>
        {game.status === 'playing' ? (
          <Panel className="space-y-1 p-3 text-sm leading-6">
            <p className="text-base text-title">{turnText(game)}</p>
            <p>{campLine(game, 'coral')}</p>
            <p>{campLine(game, 'jade')}</p>
            {selection.message ? <p className="text-accent">{selection.message}</p> : null}
          </Panel>
        ) : (
          <MatchSettlement
            result={turnText(game)}
            detail={resultText(game)}
            moves={playCount(game.events)}
            elapsed={startedAt !== null && endedAt !== null ? endedAt - startedAt : null}
          >
            <Button variant="primary" onClick={() => useCheckers.getState().rematch()}>再来一局</Button>
            <Link to="/checkers/review" className={buttonClass()}>回看本局</Link>
          </MatchSettlement>
        )}
        <div className="desk-actions">
          {game.status === 'playing' ? (
            <Button variant="primary" disabled={!ready} onClick={finish}>完成这手</Button>
          ) : null}
          <Button disabled={selection.path.length === 0} onClick={() => setSelection(retreatHop(selection))}>退回一跳</Button>
          <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
          <Button disabled={!selection.from && playCount(game.events) === 0} onClick={undo}>悔棋</Button>
          {game.status === 'playing' ? <Button onClick={restart}>重新开始</Button> : null}
        </div>
        <div className="desk-more space-y-2 text-sm leading-6">
          <p>本局先手：{sideLabel(game.first)}</p>
          {game.passed ? <p>{passText(game.passed)}</p> : null}
          {blockedText(game, game.turn) ? <p>{blockedText(game, game.turn)}</p> : null}
          {stallText(game) ? <p>{stallText(game)}</p> : null}
          {game.lastMove ? <p>上一手：{describeMove(game.events.filter((event) => event.type === 'play').at(-1)?.side ?? game.turn, game.lastMove)}</p> : null}
          <p className="text-muted">方向键移动焦点，回车选棋或预览，Esc 取消。拖动和多指不会落子。</p>
        </div>
      </aside>
      <CheckersTools open={tool} onClose={() => setTool(null)} />
      <Modal open={confirmRestart} title="重新开始？" onClose={() => setConfirmRestart(false)}>
        <p className="text-sm leading-6">这局还没结束。重开会保持本局先手。</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => { useCheckers.getState().restart(); setConfirmRestart(false) }}>重新开始</Button>
          <Button onClick={() => setConfirmRestart(false)}>继续下</Button>
        </div>
      </Modal>
    </main>
  )
}
