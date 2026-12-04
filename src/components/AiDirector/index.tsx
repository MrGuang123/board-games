import { useEffect, useRef } from 'react'
import { minThinkMs } from '@/content/ai'
import { chooseMedium } from '@/ai/heuristic'
import { ANIM } from '@/content/animation'
import { isAiTurn } from '@/game/match'
import { placeStone } from '@/game/rules'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { requestAiMove } from '@/utils/aiClient'
import { useReducedMotion } from '@/utils/motion'

function readGame() {
  const game = useGame.getState()
  return {
    board: game.board,
    moves: game.moves,
    currentPlayer: game.currentPlayer,
    status: game.status,
    winner: game.winner,
    winLines: game.winLines,
  }
}

export function AiDirector({ ready }: { ready: boolean }) {
  const config = useGame((state) => state.config)
  const status = useGame((state) => state.status)
  const current = useGame((state) => state.currentPlayer)
  const version = useGame((state) => state.version)
  const moveCount = useGame((state) => state.moves.length)
  const clearing = useUi((state) => state.isClearing)
  const reduced = useReducedMotion()
  const wait = useRef(0)

  useEffect(() => {
    if (!ready || clearing) return
    const game = useGame.getState()
    if (game.config.mode !== 'ai' || !isAiTurn(readGame(), game.config)) return
    const versionAt = game.version
    const level = game.config.level
    const seed = Math.floor(Math.random() * 0x7fffffff)
    const last = game.moves.at(-1)
    const drop = last && last.player === game.config.human ? (reduced ? ANIM.dropReduced : ANIM.drop) : 0
    const earliest = performance.now() + drop + minThinkMs(level, reduced)
    let cancelled = false
    const cancelRequest = requestAiMove({ state: readGame(), level, seed }, (result) => {
      const delay = Math.max(0, earliest - performance.now())
      wait.current = window.setTimeout(() => {
        if (cancelled) return
        const latest = useGame.getState()
        if (latest.version !== versionAt || latest.config.mode !== 'ai') return
        if (!isAiTurn(readGame(), latest.config)) return
        const checked = placeStone(readGame(), result.point)
        const point = checked.ok ? result.point : chooseMedium({ state: readGame(), seed }).point
        const confirmed = point === result.point ? checked : placeStone(readGame(), point)
        if (!confirmed.ok) {
          console.error('AI 落子无效', point)
          return
        }
        useGame.getState().place(point)
      }, delay)
    })
    return () => {
      cancelled = true
      cancelRequest()
      window.clearTimeout(wait.current)
    }
  }, [ready, clearing, config, status, current, version, moveCount, reduced])

  useEffect(() => {
    const game = useGame.getState()
    if (!isAiTurn(readGame(), game.config)) return
    useUi.getState().setHoverPoint(null)
    useUi.getState().setPendingPoint(null)
  }, [config, status, current, version])

  return null
}
