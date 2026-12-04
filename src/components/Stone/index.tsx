import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh, MeshPhysicalMaterial } from 'three'
import { ANIM } from '@/content/animation'
import { COLOR, STONE_DIAMETER, STONE_HEIGHT } from '@/content/board'
import { winnerIsAi } from '@/game/match'
import type { Move, Point, WinLine } from '@/game/types'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { clamp01, easeInQuad, easeOutBack, easeOutCubic } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'
import { pointToWorld } from '@/utils/coords'
import { ignoreRaycast } from '@/utils/raycast'
import { cloneStoneMaterial, stoneGeometry, stoneMaterial } from './materials'

const Y_SCALE = STONE_HEIGHT / STONE_DIAMETER
const EMPTY_WIN_LINES: WinLine[] = []

export type StoneMotion = 'idle' | 'drop' | 'exit' | 'clear'

function winStep(lines: WinLine[], point: Point): number | null {
  let best: number | null = null
  for (const line of lines) {
    const index = line.findIndex((item) => item.x === point.x && item.y === point.y)
    if (index >= 0) best = best === null ? index : Math.min(best, index)
  }
  return best
}

export function Stone({
  move,
  motion,
  delay = 0,
  onDone,
  external = false,
  winLines: winLinesOverride,
}: {
  move: Move
  motion: StoneMotion
  delay?: number
  onDone?: () => void
  external?: boolean
  winLines?: WinLine[]
}) {
  const ref = useRef<Mesh>(null)
  const motionReduced = useReducedMotion()
  const simple = useSettings((state) => state.presentation === 'simple')
  const reduced = motionReduced || simple
  const storeWinLines = useGame((state) => !external && state.status === 'won' ? state.winLines : EMPTY_WIN_LINES)
  const winStartedAt = useUi((state) => state.winStartedAt)
  const winSkipped = useUi((state) => state.winSkipped)
  const rejected = useUi((state) => state.rejected)
  const mutedWin = useGame((state) => !external && winnerIsAi(state.winner, state.config))
  const winLines = external ? winLinesOverride ?? EMPTY_WIN_LINES : storeWinLines
  const resting = pointToWorld(move.point)
  const leaving = motion === 'exit' || motion === 'clear'
  const winIndex = leaving ? null : winStep(winLines, move.point)
  const winning = winIndex !== null
  const [fadeOnMount] = useState(() => motion === 'drop')
  const dropStart = useRef(0)
  const exitStart = useRef(0)
  const lessonWinStart = useRef<number | null>(null)
  const finished = useRef(false)

  const material = useMemo(() => {
    const fade = fadeOnMount && reduced
    if (leaving) return cloneStoneMaterial(move.player, { transparent: true })
    if (winning) return cloneStoneMaterial(move.player, { win: true, transparent: fade, winColor: mutedWin ? COLOR.winMuted : COLOR.win })
    if (fade) return cloneStoneMaterial(move.player, { transparent: true })
    return stoneMaterial(move.player)
  }, [leaving, winning, move.player, reduced, fadeOnMount, mutedWin])

  useEffect(() => {
    const shared = stoneMaterial(move.player)
    return () => {
      if (material !== shared) material.dispose()
    }
  }, [material, move.player])

  useFrame(() => {
    const mesh = ref.current
    if (!mesh) return
    const now = performance.now()
    let y = resting.y
    let x = resting.x
    let opacity = 1
    let scaleXZ = 1
    let scaleY = 1
    let lift = 0

    if (fadeOnMount && motion !== 'exit' && motion !== 'clear') {
      if (dropStart.current === 0) dropStart.current = now
      const duration = reduced ? ANIM.dropReduced : ANIM.drop
      const elapsed = now - dropStart.current
      const progress = clamp01(elapsed / duration)
      if (reduced) opacity = progress
      else y = resting.y + ANIM.dropHeight * (1 - easeInQuad(progress))
      if (!reduced && progress >= 1) {
        const landed = elapsed - duration
        if (landed < ANIM.squash) {
          const squeeze = landed / ANIM.squash
          scaleXZ = 1 + 0.06 * squeeze
          scaleY = 1 - 0.15 * squeeze
        } else if (landed < ANIM.squash + ANIM.rebound) {
          const rebound = easeOutBack(clamp01((landed - ANIM.squash) / ANIM.rebound))
          scaleXZ = 1.06 - 0.06 * rebound
          scaleY = 0.85 + 0.15 * rebound
        }
      }
    }

    if (leaving) {
      if (exitStart.current === 0) exitStart.current = now
      const duration = reduced ? ANIM.undoReduced : motion === 'clear' ? ANIM.clearPiece : ANIM.undo
      const elapsed = now - exitStart.current - delay
      const progress = elapsed < 0 ? 0 : clamp01(elapsed / duration)
      const eased = easeOutCubic(progress)
      if (elapsed >= 0) {
        opacity = 1 - eased
        if (!reduced) {
          y = resting.y + ANIM.undoLift * eased
          if (motion === 'clear') {
            scaleXZ = 1 - 0.45 * eased
            scaleY = 1 - 0.45 * eased
          }
        }
      }
      if (progress >= 1 && !finished.current) {
        finished.current = true
        onDone?.()
      }
    }

    const surface = mesh.material as MeshPhysicalMaterial
    if (winning && winIndex !== null) {
      lessonWinStart.current ??= now
      const startedAt = external ? lessonWinStart.current : winStartedAt
      if (reduced || (!external && winSkipped)) {
        surface.emissiveIntensity = 0.45
      } else if (startedAt !== null) {
        const wait = Math.min(480, winIndex * ANIM.winStep)
        const progress = clamp01((now - startedAt - wait) / ANIM.winLift)
        surface.emissiveIntensity = 0.52 * progress
        if (!external && !mutedWin) lift = ANIM.winLiftHeight * Math.sin(Math.PI * progress)
      } else {
        surface.emissiveIntensity = 0
      }
    } else {
      lessonWinStart.current = null
    }

    if (
      rejected &&
      rejected.point.x === move.point.x &&
      rejected.point.y === move.point.y &&
      !reduced &&
      !leaving
    ) {
      const elapsed = now - rejected.at
      if (elapsed >= 0 && elapsed < ANIM.shake) {
        x += Math.sin((elapsed / ANIM.shake) * Math.PI * 6) * 0.06
      }
    }

    mesh.position.set(x, y + lift, resting.z)
    mesh.scale.set(scaleXZ, Y_SCALE * scaleY, scaleXZ)
    if (surface !== stoneMaterial(move.player)) {
      surface.transparent = opacity < 0.999
      surface.opacity = opacity
      if (leaving) surface.depthWrite = opacity > 0.2
    }
  })

  return (
    <mesh
      ref={ref}
      geometry={stoneGeometry()}
      material={material}
      castShadow
      receiveShadow
      raycast={ignoreRaycast}
    />
  )
}
