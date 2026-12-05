import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { MatchLayout } from '@/components/MatchLayout'
import { MatchSettlement } from '@/components/MatchSettlement'
import { XiangqiNewMatch } from '@/components/MatchSetup/XiangqiNewMatch'
import { Modal } from '@/components/Modal'
import { Panel } from '@/components/Panel'
import { XiangqiBoard, type XiangqiMark } from '@/components/XiangqiBoard'
import { XiangqiTools } from '@/components/XiangqiTools'
import { useXiangqiComputer } from '@/xiangqi/ai/useXiangqiComputer'
import { useXiangqiHint } from '@/xiangqi/ai/useXiangqiHint'
import { findGeneral, pieceAt, sameSquare } from '@/xiangqi/board'
import { isXiangqiComputerTurn, type XiangqiMatchConfig } from '@/xiangqi/match'
import { listNotations } from '@/xiangqi/notation'
import { clickSquare, destinations, emptySelection, type Selection } from '@/xiangqi/selection'
import { playXiangqi } from '@/xiangqi/sound'
import { matchLabel, matchMoveText, matchSideLabel, matchTurnText, resultReasonText, squareLabelAt } from '@/xiangqi/text'
import { needsConfirm, useXiangqiSettings } from '@/stores/xiangqiSettings'
import { useXiangqi } from '@/stores/xiangqi'
import type { Square, XiangqiState } from '@/xiangqi/types'
import { describeHint } from './hintText'

function startingFocus(config: XiangqiMatchConfig): Square {
  return { file: 4, rank: config.mode === 'ai' && config.human === 'black' ? 0 : 9 }
}

export function XiangqiPlay() {
  const game = useXiangqi((state) => state.game)
  const config = useXiangqi((state) => state.config)
  const version = useXiangqi((state) => state.version)
  const canUndo = useXiangqi((state) => state.canUndo)
  const startedAt = useXiangqi((state) => state.startedAt)
  const endedAt = useXiangqi((state) => state.endedAt)
  const confirmMode = useXiangqiSettings((state) => state.confirm)
  const [selection, setSelection] = useState<Selection>(emptySelection)
  const [focus, setFocus] = useState(() => startingFocus(config))
  const [flipped, setFlipped] = useState(false)
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [newMatch, setNewMatch] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const modalOpen = confirmRestart || newMatch || tool !== null
  const [tracked, setTracked] = useState(version)
  if (tracked !== version) {
    setTracked(version)
    setSelection(emptySelection)
  }

  const notes = useMemo(() => listNotations(game?.moves ?? []), [game?.moves])
  useEffect(() => { document.title = '象棋对局' }, [])
  useEffect(() => {
    if (!useXiangqi.getState().game) useXiangqi.getState().startNew()
  }, [])
  useLayoutEffect(() => useXiangqi.subscribe(({ game: next, config: match }, { game: previous }) => {
    if (!next || !previous || next.moves.length !== previous.moves.length + 1) return
    const played = next.moves.at(-1)
    if (!played) return
    if (next.status === 'won') {
      const player = match.mode === 'ai' ? match.human : played.side
      playXiangqi(next.winner === player ? 'win' : 'lose', played.side)
    } else {
      playXiangqi(next.status === 'draw' ? 'draw' : 'place', played.side)
    }
  }), [])
  const { failed, retry, thinking, requestHint } = useXiangqiComputer(confirmRestart || newMatch)
  const computerTurn = isXiangqiComputerTurn(game, config)
  const showHint = config.mode === 'ai' && game?.status === 'playing'
  const canHint = showHint && !computerTurn
  const hint = useXiangqiHint(canHint, version, requestHint)

  if (!game) return <main className="game-entry game-entry--xiangqi" />

  const optionList = computerTurn ? [] : destinations(game, selection.from)
  const lastMove = game.moves.at(-1) ?? null
  const lastNotation = notes.at(-1)?.line
  const latest = lastMove && lastNotation ? matchMoveText(lastMove.side, lastNotation, config) : null
  const computerPlayedLast = config.mode === 'ai' && lastMove && lastMove.side !== config.human
  const marks = boardMarks(game, selection, focus, optionList, lastMove)
  const ghostPiece = selection.preview ? pieceAt(game.board, selection.from ?? selection.preview) : null
  const ended = game.status !== 'playing'
  const computerStatus = failed ? '电脑还没走成' : thinking ? '电脑正在思考' : null
  const status = computerStatus ? `${computerStatus}${game.inCheck ? '，电脑须应将' : ''}` : matchTurnText(game, config)
  const outcomeReason = ended && config.mode === 'ai' ? resultReasonText(game, config) : null
  const shownHint = canHint ? hint.result : null
  const hintSquares = hint.level >= 2 ? shownHint?.related : undefined
  const hintMove = hint.level === 3 ? shownHint?.move : undefined
  const hintMessage = hint.status === 'ready' ? (
    <>
      {describeHint(game, hint)}
      {hintMove ? (
        <span className="sr-only">
          起点在{squareLabelAt(game, hintMove.from, flipped)}。目标在{squareLabelAt(game, hintMove.to, flipped)}。
        </span>
      ) : hintSquares?.length ? (
        <span className="sr-only">标出{hintSquares.map((square) => squareLabelAt(game, square, flipped)).join('。')}。</span>
      ) : null}
    </>
  ) : ''
  const live = [
    status,
    outcomeReason,
    computerPlayedLast ? latest : null,
    selection.message,
    squareLabelAt(game, focus, flipped),
  ].filter(Boolean).join('。')

  const activate = (square: Square, pointerType: string) => {
    if (computerTurn || modalOpen) return
    const result = clickSquare(game, selection, square, needsConfirm(confirmMode, pointerType))
    if (result.selection.message) playXiangqi('illegal', game.turn)
    setSelection(result.selection)
    if (result.move) useXiangqi.getState().confirm(result.move)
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
    else useXiangqi.getState().restart()
  }

  return (
    <MatchLayout
      className="game-entry--xiangqi"
      exitTo="/xiangqi"
      learnTo="/xiangqi/learn"
      onNewMatch={() => setNewMatch(true)}
      onRules={() => setTool('rules')}
      onSettings={() => setTool('settings')}
      hint={showHint ? { ...hint, enabled: canHint && !modalOpen, message: hintMessage } : undefined}
      board={(
        <XiangqiBoard
          board={game.board}
          flipped={flipped}
          marks={marks}
          hintSquares={hintSquares}
          hintMove={hintMove}
          focus={focus}
          ghost={selection.preview && ghostPiece ? { square: selection.preview, piece: ghostPiece } : null}
          labelFor={(square) => squareLabelAt(game, square, flipped)}
          onFocus={setFocus}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={selection.from || canUndo ? undo : undefined}
        />
      )}
      status={ended ? (
        <MatchSettlement
          result={status}
          detail={outcomeReason}
          moves={game.moves.length}
          elapsed={startedAt !== null && endedAt !== null ? endedAt - startedAt : null}
          moveLabel="着"
        >
          <Button variant="primary" onClick={() => useXiangqi.getState().rematch()}>再来一局</Button>
          <Link to="/xiangqi/review" className={buttonClass()}>回看本局</Link>
        </MatchSettlement>
      ) : (
        <Panel className="space-y-1 p-3 text-sm leading-6">
          <p className="text-base text-title">{status}</p>
          <p className="text-muted">{matchLabel(config)}</p>
          <p>{matchSideLabel('red', config)}对{matchSideLabel('black', config)}，已走 {game.moves.length} 着</p>
          {selection.message ? <p className="text-accent">{selection.message}</p> : null}
        </Panel>
      )}
      details={(
        <>
          <p className="sr-only" aria-live="polite">{live}</p>
          {latest ? <p>上一着：{latest}</p> : null}
          {config.mode === 'ai' && notes.length > 0 ? (
            <details>
              <summary className="cursor-pointer">本局着法</summary>
              <ol className="list-decimal pl-6" aria-label="本局着法">
                {notes.map(({ line }, index) => <li key={index}>{matchMoveText(game.moves[index].side, line, config)}</li>)}
              </ol>
            </details>
          ) : null}
          <p className="text-muted">方向键移动焦点，回车选棋或走子，Esc 取消。拖动和多指不会走子。规则：家庭对弈。</p>
        </>
      )}
      actions={(
        <>
          {game.status === 'playing' ? (
            <Button variant="primary" disabled={computerTurn || !selection.preview} onClick={() => selection.preview && activate(selection.preview, 'keyboard')}>确认走子</Button>
          ) : null}
          <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
          <Button disabled={!selection.from && !canUndo} onClick={undo}>悔棋</Button>
          {game.status === 'playing' ? <Button onClick={restart}>重新开始</Button> : null}
          <Button aria-pressed={flipped} onClick={() => setFlipped((value) => !value)}>翻转棋盘</Button>
          {computerTurn && failed ? <Button variant="primary" onClick={retry}>重试</Button> : null}
        </>
      )}
    >
      <XiangqiTools open={tool} onClose={() => setTool(null)} />
      {newMatch ? (
        <XiangqiNewMatch
          inProgress={!ended && game.moves.length > 0}
          onClose={() => setNewMatch(false)}
          onStart={() => setFocus(startingFocus(useXiangqi.getState().config))}
        />
      ) : null}
      <Modal open={confirmRestart} title="重新开始？" onClose={() => setConfirmRestart(false)}>
        <p className="text-sm leading-6">这局还没结束。重开会回到开局，红方先走。</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => { useXiangqi.getState().restart(); setConfirmRestart(false) }}>重新开始</Button>
          <Button onClick={() => setConfirmRestart(false)}>继续下</Button>
        </div>
      </Modal>
    </MatchLayout>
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
