import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'
import { ANIM } from '@/content/animation'
import { COLOR, STONE_HEIGHT } from '@/content/board'
import type { Move } from '@/game/types'
import { useGame } from '@/stores/game'
import { pointToWorld } from '@/utils/coords'
import { clamp01, easeOutBack } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'

export function LastMoveMarker({ moves: override }: { moves?: Move[] } = {}) {
  const storeMoves = useGame((state) => state.moves)
  const moves = override ?? storeMoves
  const reduced = useReducedMotion()
  const ref = useRef<Mesh>(null)
  const popAt = useRef(0)
  const first = useRef(true)
  const last = moves.at(-1)

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      popAt.current = performance.now() - ANIM.marker
      return
    }
    popAt.current = performance.now() + (reduced ? ANIM.dropReduced : ANIM.drop)
  }, [moves.length, reduced])

  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const progress = reduced ? 1 : clamp01((performance.now() - popAt.current) / ANIM.marker)
    const scale = reduced ? 1 : Math.max(0, easeOutBack(progress))
    mesh.scale.setScalar(scale)
  })

  if (!last) return null
  const world = pointToWorld(last.point)
  return (
    <mesh
      ref={ref}
      position={[world.x, STONE_HEIGHT + 0.02, world.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={0}
      raycast={ignoreRaycast}
    >
      <circleGeometry args={[0.09, 28]} />
      <meshBasicMaterial color={COLOR.lastMove} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  )
}
