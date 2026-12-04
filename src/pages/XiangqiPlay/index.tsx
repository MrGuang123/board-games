import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { MatchSettlement } from '@/components/MatchSettlement'
import { Modal } from '@/components/Modal'
import { Panel } from '@/components/Panel'
import { XiangqiBoard, type XiangqiMark } from '@/components/XiangqiBoard'
import { XiangqiTools } from '@/components/XiangqiTools'
import { findGeneral, pieceAt, sameSquare } from '@/xiangqi/board'
import { listNotations } from '@/xiangqi/notation'
import { clickSquare, destinations, emptySelection, type Selection } from '@/xiangqi/selection'
import { playXiangqi } from '@/xiangqi/sound'
import { resultText, squareLabelAt, turnText } from '@/xiangqi/text'
import { needsConfirm, useXiangqiSettings } from '@/stores/xiangqiSettings'
import { useXiangqi } from '@/stores/xiangqi'
import type { Square, XiangqiState } from '@/xiangqi/types'
import '../desk.css'

export function XiangqiPlay() {
  const game = useXiangqi((state) => state.game)
  const startedAt = useXiangqi((state) => state.startedAt)
  const endedAt = useXiangqi((state) => state.endedAt)
  const confirmMode = useXiangqiSettings((state) => state.confirm)
  const [selection, setSelection] = useState<Selection>(emptySelection)
  const [focus, setFocus] = useState<Square>({ file: 4, rank: 9 })
  const [flipped, setFlipped] = useState(false)
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const signature = game ? `${game.moves.length}:${game.status}:${game.turn}` : 'empty'
  const [tracked, setTracked] = useState(signature)
  if (tracked !== signature) {
    setTracked(signature)
    setSelection(emptySelection)
  }

  const notes = useMemo(() => listNotations(game?.moves ?? []), [game?.moves])
  useEffect(() => { document.title = '象棋对局' }, [])
  useEffect(() => {
    if (!useXiangqi.getState().game) useXiangqi.getState().startNew()
  }, [])

  if (!game) return <main className="desk game-entry--xiangqi" />

  const optionList = destinations(game, selection.from)
  const marks = boardMarks(game, selection, focus, optionList, game.moves.at(-1) ?? null)
  const ghostPiece = selection.preview ? pieceAt(game.board, selection.from ?? selection.preview) : null
  const ended = game.status !== 'playing'
  const live = [
    turnText(game),
    selection.message,
    squareLabelAt(game, focus, flipped),
  ].filter(Boolean).join('。')

  const activate = (square: Square, pointerType: string) => {
    const result = clickSquare(game, selection, square, needsConfirm(confirmMode, pointerType))
    if (result.selection.message) playXiangqi('illegal', game.turn)
    setSelection(result.selection)
    if (!result.move) return
    const side = game.turn
    if (!useXiangqi.getState().confirm(result.move)) return
    const next = useXiangqi.getState().game
    if (!next) return
    if (next.status === 'won') playXiangqi(next.winner === side ? 'win' : 'lose', side)
    else if (next.status === 'draw') playXiangqi('draw', side)
    else playXiangqi('place', side)
  }

  const undo = () => {
    if (selection.preview || selection.from) {
      setSelection(emptySelection)
      return
    }
    const before = game.moves.length
    useXiangqi.getState().undo()
    if ((useXiangqi.getState().game?.moves.length ?? 0) !== before) playXiangqi('undo')
  }

  const restart = () => {
    if (game.status === 'playing' && game.moves.length > 0) setConfirmRestart(true)
    else useXiangqi.getState().startNew()
  }

  return (
    <main className="desk game-entry--xiangqi">
      <div className="desk-board">
        <XiangqiBoard
          board={game.board}
          flipped={flipped}
          marks={marks}
          focus={focus}
          ghost={selection.preview && ghostPiece ? { square: selection.preview, piece: ghostPiece } : null}
          labelFor={(square) => squareLabelAt(game, square, flipped)}
          onFocus={setFocus}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={undo}
        />
      </div>
      <aside className="desk-panel">
        <p className="sr-only" aria-live="polite">{live}</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/xiangqi" className={buttonClass('ghost')}>返回象棋</Link>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('rules')}>玩法说明</button>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('settings')}>设置</button>
          <button type="button" className={buttonClass('ghost')} aria-pressed={flipped} onClick={() => setFlipped((value) => !value)}>翻转棋盘</button>
        </div>
        {ended ? (
          <MatchSettlement
            result={resultText(game) ?? '这局结束了'}
            moves={game.moves.length}
            elapsed={startedAt !== null && endedAt !== null ? endedAt - startedAt : null}
            moveLabel="着"
          >
            <Button variant="primary" onClick={() => useXiangqi.getState().startNew()}>再来一局</Button>
            <Link to="/xiangqi/review" className={buttonClass()}>回看本局</Link>
          </MatchSettlement>
        ) : (
          <Panel className="space-y-1 p-3 text-sm leading-6">
            <p className="text-base text-title">{turnText(game)}</p>
            <p>红方对黑方，已走 {game.moves.length} 着</p>
            {selection.message ? <p className="text-accent">{selection.message}</p> : null}
          </Panel>
        )}
        <div className="desk-actions">
          {game.status === 'playing' ? (
            <Button variant="primary" disabled={!selection.preview} onClick={() => selection.preview && activate(selection.preview, 'keyboard')}>确认走子</Button>
          ) : null}
          <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
          <Button disabled={!selection.from && game.moves.length === 0} onClick={undo}>悔棋</Button>
          {game.status === 'playing' ? <Button onClick={restart}>重新开始</Button> : null}
        </div>
        <div className="desk-more space-y-2 text-sm leading-6">
          {notes.length > 0 ? <p>上一着：{notes[notes.length - 1]?.line}</p> : null}
          <p className="text-muted">方向键移动焦点，回车选棋或走子，Esc 取消。拖动和多指不会走子。规则：家庭对弈。</p>
        </div>
      </aside>
      <XiangqiTools open={tool} onClose={() => setTool(null)} />
      <Modal open={confirmRestart} title="重新开始？" onClose={() => setConfirmRestart(false)}>
        <p className="text-sm leading-6">这局还没结束。重开会回到开局，红方先走。</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => { useXiangqi.getState().startNew(); setConfirmRestart(false) }}>重新开始</Button>
          <Button onClick={() => setConfirmRestart(false)}>继续下</Button>
        </div>
      </Modal>
    </main>
  )
}

function boardMarks(
  state: XiangqiState,
  selection: Selection,
  focus: Square,
  options: Array<{ square: Square, capture: boolean }>,
  last: { from: Square, to: Square } | null,
): Array<{ square: Square, mark: XiangqiMark }> {
  const marks: Array<{ square: Square, mark: XiangqiMark }> = [{ square: focus, mark: 'keyboard-focus' }]
  if (selection.from) marks.push({ square: selection.from, mark: 'selected' })
  if (selection.preview) marks.push({ square: selection.preview, mark: 'preview' })
  for (const option of options) marks.push({ square: option.square, mark: option.capture ? 'legal-capture' : 'legal-move' })
  if (last) {
    marks.push({ square: last.from, mark: 'last-origin' }, { square: last.to, mark: 'last-destination' })
  }
  if (state.inCheck) {
    const general = findGeneral(state.board, state.turn)
    if (general) marks.push({ square: general, mark: 'in-check' })
  }
  return marks.filter((mark, index, list) => list.findIndex((item) => item.mark === mark.mark && sameSquare(item.square, mark.square)) === index)
}
