import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { ANIM } from '@/content/animation'
import { CAMERA_DISTANCE_SCALE, CAMERA_ELEVATION, CAMERA_MAX_POLAR } from '@/content/board'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { cameraPosition, defaultCameraDistance } from '@/utils/camera'
import { pointToWorld } from '@/utils/coords'
import { clamp01, easeInOutCubic } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'

const DEG = Math.PI / 180

type Tween = {
  from: Vector3
  to: Vector3
  fromTarget: Vector3
  toTarget: Vector3
  start: number
  duration: number
  win: boolean
  onDone?: () => void
}

export function CameraRig({ onReady }: { onReady?: () => void }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const controls = useRef<OrbitControlsImpl>(null)
  const tween = useRef<Tween | null>(null)
  const ready = useRef(false)
  const userMoved = useRef(false)
  const controlStarted = useRef(false)
  const syncingControls = useRef(false)
  const reduced = useReducedMotion()
  const cameraNonce = useUi((state) => state.cameraNonce)
  const cameraMode = useUi((state) => state.cameraMode)
  const winStartedAt = useUi((state) => state.winStartedAt)
  const winSkipped = useUi((state) => state.winSkipped)
  const status = useGame((state) => state.status)
  const winLines = useGame((state) => state.winLines)
  const distance = useMemo(
    () => defaultCameraDistance(size.width / Math.max(size.height, 1)),
    [size.width, size.height],
  )
  const seenNonce = useRef(cameraNonce)
  const winHandled = useRef(false)
  const onReadyRef = useRef(onReady)
  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  const syncControls = useCallback(() => {
    syncingControls.current = true
    controls.current?.update()
    syncingControls.current = false
  }, [])

  const finishEntry = useCallback(() => {
    if (ready.current) return
    ready.current = true
    onReadyRef.current?.()
  }, [])

  const begin = useCallback(
    (to: Vector3, toTarget: Vector3, duration: number, onDone?: () => void, win = false) => {
      tween.current = {
        from: camera.position.clone(),
        to,
        fromTarget: controls.current?.target.clone() ?? new Vector3(),
        toTarget,
        start: performance.now(),
        duration: Math.max(1, duration),
        win,
        onDone,
      }
    },
    [camera],
  )

  useEffect(() => {
    if (ready.current) return
    const mode = useUi.getState().cameraMode
    const destination = cameraPosition(0, mode === 'top' ? 89 : CAMERA_ELEVATION, distance)
    const target = new Vector3()
    if (reduced) {
      camera.position.copy(destination)
      controls.current?.target.copy(target)
      syncControls()
      finishEntry()
      return
    }
    camera.position.copy(cameraPosition(28, 32, distance * 1.42))
    controls.current?.target.copy(target)
    syncControls()
    begin(destination, target, ANIM.introCamera, finishEntry)
  }, [camera, distance, reduced, begin, syncControls, finishEntry])

  useEffect(() => {
    if (cameraNonce === seenNonce.current) return
    seenNonce.current = cameraNonce
    userMoved.current = false
    winHandled.current = true
    const target = new Vector3()
    const pose =
      cameraMode === 'top' ? cameraPosition(0, 89, distance) : cameraPosition(0, CAMERA_ELEVATION, distance)
    begin(pose, target, reduced ? ANIM.cameraReduced : ANIM.camera, finishEntry)
  }, [cameraNonce, cameraMode, distance, reduced, begin, finishEntry])

  useEffect(() => {
    if (status !== 'won') {
      winHandled.current = false
      return
    }
    if (reduced || winSkipped) {
      if (tween.current?.win) tween.current = null
      return
    }
    if (!winStartedAt || winHandled.current || userMoved.current) return
    const timer = window.setTimeout(() => {
      if (userMoved.current) return
      const focus = focusPoint(winLines)
      const duration = ANIM.winCameraEnd - ANIM.winCameraStart
      begin(cameraPosition(0, 62, distance * 0.75).add(focus), focus, duration, undefined, true)
      winHandled.current = true
    }, ANIM.winCameraStart)
    return () => window.clearTimeout(timer)
  }, [status, winStartedAt, winSkipped, reduced, winLines, distance, begin])

  useEffect(() => {
    if (!ready.current || userMoved.current || tween.current) return
    if (status === 'won') return
    const pose = cameraPosition(0, cameraMode === 'top' ? 89 : CAMERA_ELEVATION, distance)
    camera.position.copy(pose)
    controls.current?.target.set(0, 0, 0)
    syncControls()
  }, [distance, camera, cameraMode, status, syncControls])

  useFrame(() => {
    const current = tween.current
    const rig = controls.current
    if (!current || !rig) return
    const progress = clamp01((performance.now() - current.start) / current.duration)
    const eased = easeInOutCubic(progress)
    camera.position.lerpVectors(current.from, current.to, eased)
    rig.target.lerpVectors(current.fromTarget, current.toTarget, eased)
    syncControls()
    camera.position.lerpVectors(current.from, current.to, eased)
    if (progress >= 1) {
      tween.current = null
      current.onDone?.()
    }
  })

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0}
      maxPolarAngle={CAMERA_MAX_POLAR * DEG}
      minDistance={distance * CAMERA_DISTANCE_SCALE.min}
      maxDistance={distance * CAMERA_DISTANCE_SCALE.max}
      onStart={() => { controlStarted.current = true }}
      onEnd={() => { controlStarted.current = false }}
      onChange={() => {
        if (!controlStarted.current || syncingControls.current) return
        const pending = tween.current
        tween.current = null
        userMoved.current = true
        if (!ready.current) pending?.onDone?.()
      }}
    />
  )
}

function focusPoint(lines: { x: number; y: number }[][]) {
  const unique = new Map<string, { x: number; y: number }>()
  for (const line of lines) {
    for (const point of line) unique.set(`${point.x}:${point.y}`, point)
  }
  const points = [...unique.values()]
  if (points.length === 0) return new Vector3()
  const world = points.map((point) => pointToWorld(point))
  const x = world.reduce((sum, item) => sum + item.x, 0) / world.length
  const z = world.reduce((sum, item) => sum + item.z, 0) / world.length
  return new Vector3(x, 0, z)
}
