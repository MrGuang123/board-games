import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AudioDirector } from '@/components/AudioDirector'
import { AiDirector } from '@/components/AiDirector'
import { BoardSurface } from '@/components/BoardSurface'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { MatchEffects } from '@/components/MatchEffects'
import { MatchLayout } from '@/components/MatchLayout'
import { MatchSettlement } from '@/components/MatchSettlement'
import { MatchStorageNotice } from '@/components/MatchStorageNotice'
import { matchLabel, matchStatus, sideName } from '@/components/matchText'
import { Panel } from '@/components/Panel'
import { canUndoMatch, isAiTurn } from '@/game/match'
import { formatPoint } from '@/game/notation'
import type { Point } from '@/game/types'
import { useGame } from '@/stores/game'
import { requestRestart, requestUndo } from '@/stores/session'
import { useUi } from '@/stores/ui'
import { cn } from '@/utils/format'
import { hintMessage } from './hintText'
import { useGomokuHint } from './useGomokuHint'
import './style.css'

export function Play() {
  const [ready, setReady] = useState(false)
  const markReady = useCallback(() => setReady(true), [])
  const board = useGame((state) => state.board)
  const moves = useGame((state) => state.moves)
  const winLines = useGame((state) => state.winLines)
  const player = useGame((state) => state.currentPlayer)
  const status = useGame((state) => state.status)
  const winner = useGame((state) => state.winner)
  const config = useGame((state) => state.config)
  const startedAt = useGame((state) => state.startedAt)
  const endedAt = useGame((state) => state.endedAt)
  const version = useGame((state) => state.version)
  const aiTurn = useGame((state) => isAiTurn(state, state.config))
  const canUndo = useGame((state) => canUndoMatch(state, state.config))
  const activeDialog = useUi((state) => state.activeDialog)
  const clearing = useUi((state) => state.isClearing)
  const pending = useUi((state) => state.pendingPoint)
  const flashAt = useUi((state) => state.statusFlashAt)
  const cameraMode = useUi((state) => state.cameraMode)

  useEffect(() => () => useUi.getState().closeDialog(), [])

  const playing = status === 'playing'
  const playerTurn = ready && playing && !aiTurn && !clearing
  const enabled = playerTurn && !activeDialog
  const showHint = playing && config.mode === 'ai'
  const hint = useGomokuHint(showHint && playerTurn, version)
  const blockedReason = !playing ? '这一局已经结束。' :
    aiTurn ? '电脑正在思考。' : clearing ? '正在清理棋盘。' : '棋盘准备中。'
  const currentStatus = matchStatus(status, winner, player, config)
  const lastMove = moves.at(-1)
  const lastMoveText = lastMove
    ? `${lastMove.player === 'black' ? '黑棋' : '白棋'} ${formatPoint(lastMove.point)}`
    : null
  const spokenStatus = lastMoveText ? `最近一手，${lastMoveText}。${currentStatus}` : currentStatus

  const undo = () => {
    if (useUi.getState().pendingPoint) cancelPreview()
    else requestUndo()
  }

  return (
    <MatchLayout
      className="gomoku-match"
      exitTo="/gomoku"
      learnTo="/learn"
      onNewMatch={() => useUi.getState().openDialog('newGame')}
      onRules={() => useUi.getState().openDialog('rules')}
      onSettings={() => useUi.getState().openDialog('settings')}
      hint={showHint ? { ...hint, enabled, message: hintMessage(hint) } : undefined}
      board={
        <BoardSurface
          moves={moves}
          winLines={winLines}
          hintStones={hint.level >= 2 ? hint.result?.related : undefined}
          recommendedPoint={hint.level === 3 ? hint.result?.point : null}
          resetKey={version}
          showConfirmationButtons={false}
          onReady={markReady}
          input={{
            board, player, enabled, blockedReason,
            onPoint: (point) => placePlayerStone(point, version),
            onOccupied: (point) => useUi.getState().rejectPoint(point),
            onUndo: undo,
          }}
        />
      }
      status={
        <>
          <p className="sr-only" aria-live="polite" aria-atomic="true">{spokenStatus}</p>
          {playing ? (
            <Panel className="space-y-1 p-3 text-sm leading-6">
              <p className={cn('status-swap text-base text-title', flashAt !== null && 'status-flash')} key={`${currentStatus}-${flashAt ?? 0}`}>
                {currentStatus}
              </p>
              <p className="text-muted">{matchLabel(config)}</p>
              <p>{sideName('black', config)}对{sideName('white', config)}，已走 {moves.length} 手</p>
            </Panel>
          ) : (
            <MatchSettlement
              result={currentStatus}
              detail={status === 'won' ? '连成五子，赢下本局。' : '棋盘已下满。'}
              moves={moves.length}
              elapsed={startedAt !== null && endedAt !== null ? endedAt - startedAt : null}
            >
              <Button variant="primary" disabled={clearing} onClick={requestRestart}>再来一局</Button>
              <Link to="/review" state={{ fromResult: true }} className={buttonClass()}>回看本局</Link>
            </MatchSettlement>
          )}
        </>
      }
      details={
        <>
          <MatchStorageNotice />
          {lastMoveText ? <p>上一手：{lastMoveText}</p> : null}
          <div className="gomoku-camera-controls flex flex-wrap gap-2">
            <Button onClick={() => useUi.getState().requestCamera('default')}>重置视角</Button>
            <Button
              variant={cameraMode === 'top' ? 'primary' : 'secondary'}
              aria-pressed={cameraMode === 'top'}
              onClick={() => useUi.getState().requestCamera(cameraMode === 'top' ? 'default' : 'top')}
            >
              俯视
            </Button>
          </div>
        </>
      }
      actions={
        <>
          {playing ? (
            <>
              <Button variant="primary" disabled={!enabled || !pending} onClick={() => {
                if (!pending) return
                cancelPreview()
                placePlayerStone(pending, version)
              }}>确认走子</Button>
              <Button disabled={!pending} onClick={cancelPreview}>取消</Button>
            </>
          ) : null}
          <Button disabled={clearing || (!pending && !canUndo)} onClick={undo}>悔棋</Button>
          {playing ? <Button disabled={clearing} onClick={requestRestart}>重新开始</Button> : null}
        </>
      }
    >
      <MatchEffects />
      <AudioDirector />
      <AiDirector ready={ready} />
    </MatchLayout>
  )
}

function cancelPreview() {
  const ui = useUi.getState()
  ui.setHoverPoint(null)
  ui.setPendingPoint(null)
}

function placePlayerStone(point: Point, version: number) {
  const game = useGame.getState()
  const ui = useUi.getState()
  if (game.version !== version || ui.isClearing || ui.activeDialog || isAiTurn(game, game.config)) return
  const result = game.place(point)
  if (!result.ok && result.reason === 'occupied') ui.rejectPoint(point)
}
