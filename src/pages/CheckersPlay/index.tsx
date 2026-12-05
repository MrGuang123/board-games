import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { CheckersBoard, type BoardMark } from '@/components/CheckersBoard'
import { CheckersTools } from '@/components/CheckersTools'
import { MatchLayout } from '@/components/MatchLayout'
import { MatchSettlement } from '@/components/MatchSettlement'
import { CheckersNewMatch } from '@/components/MatchSetup/CheckersNewMatch'
import { Modal } from '@/components/Modal'
import { Panel } from '@/components/Panel'
import { useCheckersComputer } from '@/checkers/ai/useCheckersComputer'
import { useCheckersHint } from '@/checkers/ai/useCheckersHint'
import { isCheckersComputerTurn, type CheckersMatchConfig } from '@/checkers/match'
import { moveEnd } from '@/checkers/rules'
import { choices, emptySelection, previewMove, pressHole, retreatHop } from '@/checkers/selection'
import { playCheckers } from '@/checkers/sound'
import { blockedText, campLine, describeMove, holeLabel, matchLabel, matchSideName, passText, resultText, sideLabel, stallText, turnText } from '@/checkers/text'
import { useCheckers } from '@/stores/checkers'
import { useCheckersReducedMotion, useCheckersSettings } from '@/stores/checkersSettings'
import { needsConfirm } from '@/utils/confirm'
import { describeHint, hintHoleCoordinate } from './hintText'

function startingFocus(config: CheckersMatchConfig) {
  return config.mode === 'ai' && config.human === 'jade' ? 'q4r-8' : 'q-4r8'
}

export function CheckersPlay() {
  const game = useCheckers((state) => state.game)
  const config = useCheckers((state) => state.config)
  const version = useCheckers((state) => state.version)
  const canUndo = useCheckers((state) => state.canUndo)
  const startedAt = useCheckers((state) => state.startedAt)
  const endedAt = useCheckers((state) => state.endedAt)
  const [selection, setSelection] = useState(emptySelection)
  const [focusId, setFocusId] = useState(() => startingFocus(config))
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [newMatch, setNewMatch] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const modalOpen = confirmRestart || newMatch || tool !== null
  const reduced = useCheckersReducedMotion()
  const confirmMode = useCheckersSettings((state) => state.confirm)
  const [tracked, setTracked] = useState(version)
  if (tracked !== version) {
    setTracked(version)
    setSelection(emptySelection)
  }

  useEffect(() => { document.title = '跳棋对局' }, [])
  useEffect(() => {
    if (!useCheckers.getState().game) useCheckers.getState().startNew()
  }, [])
  useEffect(() => useCheckers.subscribe(({ game: next, config }, { game: previous }) => {
    if (!next || !previous || next.events.length <= previous.events.length) return
    const played = next.events[previous.events.length]
    if (played?.type !== 'play') return
    if (next.status === 'won') {
      const computerWon = config.mode === 'ai' && next.winner !== config.human
      playCheckers(computerWon ? 'lose' : 'win', next.winner ?? played.side)
    } else {
      playCheckers(next.status === 'draw' ? 'draw' : 'place', played.side)
    }
  }), [])
  const { failed, retry, thinking, requestHint } = useCheckersComputer(confirmRestart || newMatch)
  const computerTurn = isCheckersComputerTurn(game, config)
  const showHint = config.mode === 'ai' && game?.status === 'playing'
  const canHint = showHint && !computerTurn
  const hint = useCheckersHint(canHint, version, requestHint)

  if (!game) return <main className="game-entry game-entry--checkers" />

  const optionList = computerTurn ? [] : choices(game, selection)
  const ready = computerTurn ? null : previewMove(game, selection)
  const plays = game.events.filter((event) => event.type === 'play')
  const lastPlay = plays.at(-1)
  const computerPlayed = config.mode === 'ai' && lastPlay && lastPlay.side !== config.human
  const latest = lastPlay ? describeMove(lastPlay.side, lastPlay.move, config) : null
  const status = failed ? '电脑还没走成' : thinking ? '电脑正在思考' : turnText(game, config)
  const passed = game.passed ? passText(game.passed, config) : null
  const blocked = blockedText(game, game.turn)
  const stall = stallText(game)
  const moves = plays.length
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
  const computerJump = computerPlayed && lastPlay.move.kind === 'jump' ? lastPlay.move : null
  const route = selection.from ? [selection.from, ...selection.path] : computerJump ? [computerJump.from, ...computerJump.path] : []
  const shownHint = canHint ? hint.result : null
  const hintHoles = shownHint && hint.level >= 2
    ? [shownHint.move.from, shownHint.bridge, shownHint.supported].filter((id): id is string => Boolean(id))
    : undefined
  const hintRoute = shownHint && hint.level === 3
    ? [shownHint.move.from, ...(shownHint.move.kind === 'jump' ? shownHint.move.path : [shownHint.move.to])]
    : undefined
  const hintMessage = hint.status === 'ready' ? describeHint(hint) : ''
  const labelFor = (id: string) => `${hintHoleCoordinate(id)}，${holeLabel(id, game.occupants[id] ?? null)}`
  const live = [
    status,
    computerPlayed ? latest : null,
    passed?.replace(/。$/, ''),
    selection.message,
    labelFor(focusId),
  ].filter(Boolean).join('。')

  const commit = (move: NonNullable<typeof ready>) => {
    useCheckers.getState().confirm(move)
  }

  const activate = (id: string, pointerType: string) => {
    if (computerTurn || modalOpen) return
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
    if (ready && !modalOpen) commit(ready)
  }

  const undo = () => {
    if (selection.path.length > 0 && config.mode === 'pvp') {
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
    if (game.status === 'playing' && moves > 0) setConfirmRestart(true)
    else useCheckers.getState().restart()
  }

  return (
    <MatchLayout
      className="game-entry--checkers"
      exitTo="/checkers"
      learnTo="/checkers/learn"
      onNewMatch={() => setNewMatch(true)}
      onRules={() => setTool('rules')}
      onSettings={() => setTool('settings')}
      hint={showHint ? { ...hint, enabled: canHint && !modalOpen, message: hintMessage } : undefined}
      board={(
        <CheckersBoard
          occupants={game.occupants}
          turn={game.status === 'playing' ? game.turn : null}
          marks={marks}
          route={route}
          hintHoles={hintHoles}
          hintRoute={hintRoute}
          ghost={previewEnd ? { id: previewEnd, side: game.turn } : null}
          focusId={focusId}
          onFocus={setFocusId}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={selection.from || canUndo ? undo : undefined}
          labelFor={labelFor}
          reducedMotion={reduced}
        />
      )}
      status={game.status === 'playing' ? (
        <Panel className="space-y-1 p-3 text-sm leading-6">
          <p className="text-base text-title">{status}</p>
          <p className="text-muted">{matchLabel(config)}</p>
          <p>{matchSideName('coral', config)}对{matchSideName('jade', config)}，已走 {moves} 手</p>
          {selection.message ? <p className="text-accent">{selection.message}</p> : null}
        </Panel>
      ) : (
        <MatchSettlement
          result={status}
          detail={resultText(game)}
          moves={moves}
          elapsed={startedAt !== null && endedAt !== null ? endedAt - startedAt : null}
        >
          <Button variant="primary" onClick={() => useCheckers.getState().rematch()}>再来一局</Button>
          <Link to="/checkers/review" className={buttonClass()}>回看本局</Link>
        </MatchSettlement>
      )}
      details={(
        <>
          <p className="sr-only" aria-live="polite">{live}</p>
          {latest ? <p>上一手：{latest}</p> : null}
          <p>本局先手：{sideLabel(game.first)}</p>
          <p>{campLine(game, 'coral', config)}</p>
          <p>{campLine(game, 'jade', config)}</p>
          {passed ? <p>{passed}</p> : null}
          {blocked ? <p>{blocked}</p> : null}
          {stall ? <p>{stall}</p> : null}
          {config.mode === 'ai' && game.events.length > 0 ? (
            <details>
              <summary className="cursor-pointer">本局着法</summary>
              <ul className="mt-1 space-y-1 pl-3">
                {game.events.map((event, index) => (
                  <li key={index}>{event.type === 'pass' ? passText(event.side, config) : describeMove(event.side, event.move, config)}</li>
                ))}
              </ul>
            </details>
          ) : null}
          <p className="text-muted">方向键移动焦点，回车选棋或预览，Esc 取消。拖动和多指不会落子。</p>
        </>
      )}
      actions={(
        <>
          {game.status === 'playing' ? (
            <Button variant="primary" disabled={!ready} onClick={finish}>确认走子</Button>
          ) : null}
          <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
          <Button disabled={!selection.from && !canUndo} onClick={undo}>悔棋</Button>
          {game.status === 'playing' ? <Button onClick={restart}>重新开始</Button> : null}
          <Button disabled={selection.path.length === 0} onClick={() => setSelection(retreatHop(selection))}>退回一跳</Button>
          {computerTurn && failed ? <Button variant="primary" onClick={retry}>重试</Button> : null}
        </>
      )}
    >
      <CheckersTools open={tool} onClose={() => setTool(null)} />
      {newMatch ? (
        <CheckersNewMatch
          inProgress={game.status === 'playing' && moves > 0}
          onClose={() => setNewMatch(false)}
          onStart={() => setFocusId(startingFocus(useCheckers.getState().config))}
        />
      ) : null}
      <Modal open={confirmRestart} title="重新开始？" onClose={() => setConfirmRestart(false)}>
        <p className="text-sm leading-6">这局还没结束。重开会保持本局先手。</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => { useCheckers.getState().restart(); setConfirmRestart(false) }}>重新开始</Button>
          <Button onClick={() => setConfirmRestart(false)}>继续下</Button>
        </div>
      </Modal>
    </MatchLayout>
  )
}
