import { useCallback, useEffect, useState } from 'react'
import { AudioDirector } from '@/components/AudioDirector'
import { AiDirector } from '@/components/AiDirector'
import { BoardSurface } from '@/components/BoardSurface'
import { Hud } from '@/components/Hud'
import { MatchEffects } from '@/components/MatchEffects'
import { MatchStorageNotice } from '@/components/MatchStorageNotice'
import { isAiTurn } from '@/game/match'
import type { Point } from '@/game/types'
import { useGame } from '@/stores/game'
import { requestUndo } from '@/stores/session'
import { useUi } from '@/stores/ui'
import './style.css'

export function Play() {
  const [ready, setReady] = useState(false)
  const markReady = useCallback(() => setReady(true), [])
  const board = useGame((state) => state.board)
  const moves = useGame((state) => state.moves)
  const winLines = useGame((state) => state.winLines)
  const player = useGame((state) => state.currentPlayer)
  const status = useGame((state) => state.status)
  const version = useGame((state) => state.version)
  const aiTurn = useGame((state) => isAiTurn(state, state.config))
  const activeDialog = useUi((state) => state.activeDialog)
  const clearing = useUi((state) => state.isClearing)

  useEffect(() => () => useUi.getState().closeDialog(), [])

  const enabled = ready && status === 'playing' && !aiTurn && !activeDialog && !clearing
  const blockedReason = status !== 'playing' ? '这一局已经结束。' :
    aiTurn ? '电脑正在思考。' : clearing ? '正在清理棋盘。' : '棋盘准备中。'

  return (
    <main className="play-desk scene-bg relative h-svh overflow-hidden">
      <div className="play-desk__board">
        <BoardSurface
          moves={moves}
          winLines={winLines}
          resetKey={version}
          onReady={markReady}
          input={{
            board, player, enabled, blockedReason,
            onPoint: (point) => placePlayerStone(point, version),
            onOccupied: (point) => useUi.getState().rejectPoint(point),
            onUndo: requestUndo,
          }}
        />
      </div>
      <Hud visible />
      <MatchStorageNotice className="play-desk__notice" />
      <MatchEffects />
      <AudioDirector />
      <AiDirector ready={ready} />
    </main>
  )
}

function placePlayerStone(point: Point, version: number) {
  const game = useGame.getState()
  const ui = useUi.getState()
  if (game.version !== version || ui.isClearing || ui.activeDialog || isAiTurn(game, game.config)) return
  const result = game.place(point)
  if (!result.ok && result.reason === 'occupied') ui.rejectPoint(point)
}
