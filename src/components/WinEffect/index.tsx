import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Object3D, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import { ANIM } from '@/content/animation'
import { COLOR } from '@/content/board'
import { winnerIsAi } from '@/game/match'
import type { Point, WinLine } from '@/game/types'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { pointToWorld } from '@/utils/coords'
import { clamp01 } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'

const PARTICLE_COUNT = 32

export function WinEffect() {
  const status = useGame((state) => state.status)
  const winLines = useGame((state) => state.winLines)
  const winStartedAt = useUi((state) => state.winStartedAt)
  const winSkipped = useUi((state) => state.winSkipped)
  const reduced = useReducedMotion()
  const presentation = useSettings((state) => state.presentation)
  const muted = useGame((state) => winnerIsAi(state.winner, state.config))

  if (status !== 'won' || winStartedAt === null) return null
  const staticLine = reduced || winSkipped || presentation === 'simple' || muted

  return (
    <group>
      {winLines.map((line, index) => (
        <WinRibbon
          key={index}
          line={line}
          startedAt={winStartedAt}
          skipped={staticLine}
          color={muted ? COLOR.winMuted : COLOR.win}
        />
      ))}
      {presentation === 'playful' && !staticLine ? <WinParticles lines={winLines} startedAt={winStartedAt} /> : null}
    </group>
  )
}

export function WinRibbon({
  line,
  startedAt = null,
  skipped,
  color,
}: {
  line: WinLine
  startedAt?: number | null
  skipped: boolean
  color: string
}) {
  const ref = useRef<Mesh>(null)
  const mountedAt = useRef<number | null>(null)
  const start = pointToWorld(line[0] ?? { x: 7, y: 7 })
  const end = pointToWorld(line.at(-1) ?? start)

  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const now = performance.now()
    mountedAt.current ??= now
    const elapsed = now - (startedAt ?? mountedAt.current)
    const progress = skipped
      ? 1
      : clamp01((elapsed - ANIM.winRibbonStart) / (ANIM.winRibbonEnd - ANIM.winRibbonStart))
    const dx = end.x - start.x
    const dz = end.z - start.z
    const full = Math.hypot(dx, dz) || 0.001
    const length = Math.max(0.001, full * progress)
    mesh.position.set(start.x + (dx / full) * (length / 2), 0.52, start.z + (dz / full) * (length / 2))
    mesh.scale.set(1, 1, length)
    mesh.rotation.y = Math.atan2(dx, dz)
    const material = mesh.material as MeshBasicMaterial
    material.opacity = progress <= 0 ? 0 : 0.85
  })

  return (
    <mesh ref={ref} raycast={ignoreRaycast}>
      <boxGeometry args={[0.075, 0.02, 1]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  )
}

function WinParticles({ lines, startedAt }: { lines: WinLine[]; startedAt: number }) {
  const ref = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const seeds = useMemo(() => buildSeeds(lines), [lines])

  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const elapsed = performance.now() - startedAt
    if (elapsed > ANIM.winParticlesEnd) {
      mesh.visible = false
      return
    }
    const local = clamp01((elapsed - ANIM.winParticlesStart) / (ANIM.winParticlesEnd - ANIM.winParticlesStart))
    const visible = elapsed >= ANIM.winParticlesStart
    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      const seed = seeds[index]
      if (!seed) continue
      const life = (local * 1.25 + seed.offset) % 1
      dummy.position.set(
        seed.x + seed.vx * life,
        0.4 + life * seed.rise,
        seed.z + seed.vz * life,
      )
      dummy.scale.setScalar(visible ? (1 - life) * 0.08 : 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, PARTICLE_COUNT]} raycast={ignoreRaycast}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={COLOR.win} transparent opacity={0.8} blending={AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  )
}

function buildSeeds(lines: WinLine[]) {
  const points = lines.flatMap((line) => line)
  const fallback: Point = { x: 7, y: 7 }
  return Array.from({ length: PARTICLE_COUNT }, (_, index) => {
    const point = points[index % Math.max(points.length, 1)] ?? fallback
    const world = pointToWorld(point)
    const angle = (index * 2.399963) % (Math.PI * 2)
    const spread = 0.12 + (index % 5) * 0.04
    return {
      x: world.x + Math.cos(angle) * 0.08,
      z: world.z + Math.sin(angle) * 0.08,
      vx: Math.cos(angle) * spread,
      vz: Math.sin(angle) * spread,
      rise: 1.1 + (index % 6) * 0.18,
      offset: (index % 17) / 17,
    }
  })
}
