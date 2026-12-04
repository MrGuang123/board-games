import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh, MeshBasicMaterial } from 'three'
import { ANIM } from '@/content/animation'
import { COLOR } from '@/content/board'
import type { Move } from '@/game/types'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { pointToWorld } from '@/utils/coords'
import { clamp01 } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'

export function Ripples({ moves: suppliedMoves }: { moves?: Move[] } = {}) {
  const matchMoves = useGame((state) => state.moves)
  const moves = suppliedMoves ?? matchMoves
  const presentation = useSettings((state) => state.presentation)
  const reduced = useReducedMotion()
  const enabled = !reduced && presentation !== 'simple'
  const [previous, setPrevious] = useState(moves)
  const [current, setCurrent] = useState<Move | null>(null)

  if (previous !== moves) {
    setPrevious(moves)
    const appended = moves.length === previous.length + 1 && moves.at(-2) === previous.at(-1)
    setCurrent(appended && enabled ? moves.at(-1) ?? null : null)
  }

  if (!current || !enabled) return null
  return <Ripple key={moves.length} move={current} lively={presentation === 'playful'} />
}

function Ripple({ move, lively }: { move: Move; lively: boolean }) {
  const ref = useRef<Mesh>(null)
  const startedAt = useRef<number | null>(null)
  const world = pointToWorld(move.point)

  useFrame(() => {
    const mesh = ref.current
    if (!mesh || !mesh.visible) return
    const now = performance.now()
    startedAt.current ??= now
    const elapsed = now - startedAt.current - ANIM.drop
    if (elapsed < 0) return
    const progress = clamp01(elapsed / ANIM.ripple)
    mesh.scale.setScalar(0.52 + (lively ? 1.15 : 0.74) * progress)
    const material = mesh.material as MeshBasicMaterial
    material.opacity = (lively ? 0.75 : 0.48) * (1 - progress)
    if (progress >= 1) mesh.visible = false
  })

  return (
    <mesh
      ref={ref}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[world.x, 0.026, world.z]}
      raycast={ignoreRaycast}
    >
      <ringGeometry args={[0.87, 1, 36]} />
      <meshBasicMaterial color={COLOR.win} transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
