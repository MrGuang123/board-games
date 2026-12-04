import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh, MeshBasicMaterial } from 'three'
import { COLOR, STONE_DIAMETER } from '@/content/board'
import type { Point } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { pointToWorld } from '@/utils/coords'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'

export function HintMarker({ points, stationary = false }: { points: Point[]; stationary?: boolean }) {
  const motionReduced = useReducedMotion()
  const simple = useSettings((state) => state.presentation === 'simple')
  const reduced = motionReduced || simple
  if (points.length === 0) return null
  return (
    <group>
      {points.map((point) => (
        <AmberRing key={`${point.x}-${point.y}`} point={point} reduced={reduced || stationary} color={stationary ? '#8c4ba2' : COLOR.win} />
      ))}
    </group>
  )
}

function AmberRing({ point, reduced, color }: { point: Point; reduced: boolean; color: string }) {
  const ref = useRef<Mesh>(null)
  const world = pointToWorld(point)
  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    if (reduced) {
      mesh.scale.setScalar(1)
      const material = mesh.material as MeshBasicMaterial
      material.opacity = 0.9
      return
    }
    const wave = (Math.sin(performance.now() / 700) + 1) / 2
    mesh.scale.setScalar(0.92 + wave * 0.16)
    const material = mesh.material as MeshBasicMaterial
    material.opacity = 0.95 - wave * 0.35
  })
  return (
    <mesh
      ref={ref}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[world.x, 0.045, world.z]}
      raycast={ignoreRaycast}
    >
      <ringGeometry args={[STONE_DIAMETER * 0.34, STONE_DIAMETER * 0.48, 40]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  )
}
