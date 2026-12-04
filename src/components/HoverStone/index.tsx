import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Mesh, type MeshPhysicalMaterial } from 'three'
import { ANIM } from '@/content/animation'
import { COLOR, STONE_DIAMETER, STONE_HEIGHT } from '@/content/board'
import { getCell } from '@/game/board'
import { isAiTurn } from '@/game/match'
import type { Cell, Player, Point } from '@/game/types'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { pointToWorld } from '@/utils/coords'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'
import { cloneStoneMaterial, stoneGeometry } from '@/components/Stone/materials'

const Y_SCALE = STONE_HEIGHT / STONE_DIAMETER

export function HoverStone({
  board: boardOverride,
  player: playerOverride,
  enabled,
}: {
  board?: Cell[]
  player?: Player
  enabled?: boolean
} = {}) {
  const hover = useUi((state) => state.hoverPoint)
  const pending = useUi((state) => state.pendingPoint)
  const status = useGame((state) => state.status)
  const storeBoard = useGame((state) => state.board)
  const storePlayer = useGame((state) => state.currentPlayer)
  const aiTurn = useGame((state) => isAiTurn(state, state.config))
  const board = boardOverride ?? storeBoard
  const player = playerOverride ?? storePlayer
  const active = enabled ?? (status === 'playing' && !aiTurn)
  const motionReduced = useReducedMotion()
  const simple = useSettings((state) => state.presentation === 'simple')
  const reduced = motionReduced || simple
  const point = pending ?? hover
  const visible = active && point !== null && getCell(board, point) === null
  const ref = useRef<Mesh>(null)
  const target = useRef(new Vector3())
  const placed = useRef(false)
  const material = useMemo(() => {
    const next = cloneStoneMaterial(player, { transparent: true })
    next.opacity = 0.45
    next.depthWrite = false
    return next
  }, [player])

  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    placed.current = false
  }, [visible])

  useFrame((_, delta) => {
    const mesh = ref.current
    if (!mesh || !visible || !point) return
    const world = pointToWorld(point)
    target.current.set(world.x, world.y, world.z)
    if (!placed.current) {
      mesh.position.copy(target.current)
      placed.current = true
    } else {
      const alpha = reduced ? 1 : 1 - Math.exp(-delta / (ANIM.hoverMove / 1000))
      mesh.position.lerp(target.current, alpha)
    }
    const surface = mesh.material as MeshPhysicalMaterial
    if (reduced || pending) surface.opacity = 0.45
    else {
      const wave = (Math.sin((performance.now() / ANIM.hoverBreath) * Math.PI * 2) + 1) / 2
      surface.opacity = ANIM.hoverOpacity[0] + (ANIM.hoverOpacity[1] - ANIM.hoverOpacity[0]) * wave
    }
  })

  if (!visible || !point) return null
  const world = pointToWorld(point)

  return (
    <group>
      <mesh
        ref={ref}
        geometry={stoneGeometry()}
        material={material}
        position={[world.x, world.y, world.z]}
        scale={[1, Y_SCALE, 1]}
        raycast={ignoreRaycast}
      />
      {pending ? <PendingRing point={point} /> : null}
    </group>
  )
}

function PendingRing({ point }: { point: Point }) {
  const world = pointToWorld(point)
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[world.x, 0.04, world.z]}
      raycast={ignoreRaycast}
    >
      <ringGeometry args={[STONE_DIAMETER / 2, STONE_DIAMETER / 2 + 0.05, 48]} />
      <meshBasicMaterial color={COLOR.win} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  )
}
