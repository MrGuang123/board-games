import { useLayoutEffect, useRef, useState } from 'react'
import { clearSchedule } from '@/content/animation'
import type { Move, WinLine } from '@/game/types'
import { useGame } from '@/stores/game'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'
import { Stone, type StoneMotion } from '@/components/Stone'

type ExitStone = {
  id: number
  move: Move
  delay: number
  kind: Extract<StoneMotion, 'exit' | 'clear'>
}

let exitSerial = 1

export function Stones({
  moves: override,
  animateLatest = false,
  external = false,
  winLines,
}: {
  moves?: Move[]
  animateLatest?: boolean
  external?: boolean
  winLines?: WinLine[]
}) {
  const storeMoves = useGame((state) => state.moves)
  const restartCount = useGame((state) => state.restartCount)
  const moves = override ?? storeMoves
  const showcase = override !== undefined && !animateLatest
  const reduced = useReducedMotion()
  const [exits, setExits] = useState<ExitStone[]>([])
  const previous = useRef(moves)
  const seenRestart = useRef(restartCount)
  const [bornCount] = useState(() => moves.length)

  useLayoutEffect(() => {
    if (showcase) {
      previous.current = moves
      return
    }
    const before = previous.current
    const cleared = restartCount !== seenRestart.current
    seenRestart.current = restartCount
    if (moves.length < before.length) {
      const removed = before.slice(moves.length)
      const schedule = clearSchedule(removed.length, reduced)
      setExits((current) => [
        ...current,
        ...removed.map((move, offset) => {
      const kind: ExitStone['kind'] = cleared ? 'clear' : 'exit'
      const roundUndo = !cleared && removed.length === 2
      return {
        id: exitSerial++,
        move,
        delay: cleared && !reduced
          ? (removed.length - 1 - offset) * schedule.gap
          : roundUndo && !reduced
            ? (removed.length - 1 - offset) * 80
            : 0,
        kind,
      }
        }),
      ])
    }
    previous.current = moves
  }, [moves, restartCount, showcase, reduced])

  return (
    <group raycast={ignoreRaycast}>
      {moves.map((move, index) => (
        <Stone
          key={index}
          move={move}
          external={external}
          winLines={winLines}
          motion={!showcase && index === moves.length - 1 && index >= bornCount ? 'drop' : 'idle'}
        />
      ))}
      {exits.map((exit) => (
        <Stone
          key={`exit-${exit.id}`}
          move={exit.move}
          external={external}
          winLines={winLines}
          motion={exit.kind}
          delay={exit.delay}
          onDone={() => setExits((current) => current.filter((item) => item.id !== exit.id))}
        />
      ))}
    </group>
  )
}
