import { useEffect, useRef } from 'react'
import { ANIM } from '@/content/animation'
import { winnerIsAi } from '@/game/match'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { useReducedMotion } from '@/utils/motion'
import { play, unlockAudio } from '@/utils/sound'

export function AudioDirector() {
  const moves = useGame((state) => state.moves)
  const status = useGame((state) => state.status)
  const rejectedAt = useUi((state) => state.rejected?.at)
  const reduced = useReducedMotion()
  const previousMoves = useRef(moves)
  const previousStatus = useRef(status)
  const heardRejection = useRef(rejectedAt)

  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    return () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [])

  useEffect(() => {
    const previous = previousMoves.current
    previousMoves.current = moves
    if (moves.length === previous.length + 1) {
      const player = moves[moves.length - 1]?.player ?? 'black'
      const delay = reduced ? ANIM.dropReduced : ANIM.drop
      const timer = window.setTimeout(() => play('place', player), delay)
      return () => window.clearTimeout(timer)
    }
    if (moves.length < previous.length && !useUi.getState().isClearing) play('undo')
  }, [moves, reduced])

  useEffect(() => {
    const from = previousStatus.current
    previousStatus.current = status
    if (from === status) return
    if (status !== 'won' && status !== 'draw') return
    const delay = reduced ? ANIM.dropReduced : ANIM.drop
    const game = useGame.getState()
    const name = status === 'draw' ? 'draw' : winnerIsAi(game.winner, game.config) ? 'lose' : 'win'
    const timer = window.setTimeout(() => play(name), delay)
    return () => window.clearTimeout(timer)
  }, [status, reduced])

  useEffect(() => {
    if (rejectedAt === undefined || rejectedAt === heardRejection.current) return
    heardRejection.current = rejectedAt
    play('illegal')
  }, [rejectedAt])

  return null
}
