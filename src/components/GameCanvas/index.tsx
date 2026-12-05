import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { ACESFilmicToneMapping, SRGBColorSpace, type Group, type Mesh, type Material } from 'three'
import { ANIM } from '@/content/animation'
import { BOARD_THICKNESS, CAMERA_FOV, COLOR, STONE_HEIGHT } from '@/content/board'
import { DEMO_MOVES } from '@/content/demo'
import type { Cell, Move, Player, Point, WinLine } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { cameraPosition, defaultCameraDistance } from '@/utils/camera'
import { pointToWorld } from '@/utils/coords'
import { clamp01, easeOutCubic } from '@/utils/easing'
import { useReducedMotion } from '@/utils/motion'
import { ignoreRaycast } from '@/utils/raycast'
import { Board } from '@/components/Board'
import { BoardInput } from '@/components/BoardInput'
import { CameraRig } from '@/components/CameraRig'
import { HintMarker } from '@/components/HintMarker'
import { HoverStone } from '@/components/HoverStone'
import { LastMoveMarker } from '@/components/LastMoveMarker'
import { LearnWinLine } from '@/components/LearnWinLine'
import { Ripples } from '@/components/Ripple'
import { Stones } from '@/components/Stones'
import { WinEffect } from '@/components/WinEffect'

type SceneInput = {
  enabled: boolean
  board: Cell[]
  player: Player
}

type GameCanvasProps = {
  mode?: 'play' | 'showcase' | 'learn'
  moves?: Move[]
  winLines?: WinLine[]
  hintPoints?: Point[]
  hintStones?: readonly Point[]
  recommendedPoint?: Point | null
  stonesKey?: string
  input?: SceneInput
  showLastMove?: boolean
  keyboardPoint?: Point | null
  onPoint?: (point: Point | null, pointerId: number) => void
  onHover?: (point: Point | null, pointerType: string) => void
  onReady?: () => void
  onContextLost?: () => void
}

function useCoarseScreen() {
  const query = '(pointer: coarse), (max-width: 767px)'
  const [coarse, setCoarse] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setCoarse(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return coarse
}

export function GameCanvas({
  mode = 'play',
  moves,
  winLines,
  hintPoints,
  hintStones,
  recommendedPoint,
  stonesKey,
  input,
  showLastMove = true,
  keyboardPoint,
  onPoint,
  onHover,
  onReady,
  onContextLost,
}: GameCanvasProps) {
  const coarse = useCoarseScreen()
  const learn = mode === 'learn'
  const [ready, setReady] = useState(mode !== 'play')
  const showCoordinates = useSettings((state) => (mode === 'showcase' ? true : state.showCoordinates))
  const shownMoves = learn ? moves ?? [] : mode === 'showcase' ? moves ?? DEMO_MOVES : undefined

  return (
    <Canvas
      className="h-full w-full touch-none"
      shadows="percentage"
      dpr={coarse ? [1, 1.5] : [1, 2]}
      camera={{ fov: CAMERA_FOV, near: 0.1, far: 200, position: [0, 16, 12] }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: ACESFilmicToneMapping,
        outputColorSpace: SRGBColorSpace,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
      }}
    >
      {onContextLost ? <ObserveContextLoss onContextLost={onContextLost} /> : null}
      <SceneLights coarse={coarse} />
      <fog attach="fog" args={[COLOR.backgroundEdge, 46, 92]} />
      {mode === 'showcase' ? null : <Table />}
      <ContactShadows
        position={[0, -BOARD_THICKNESS - 0.02, 0]}
        opacity={0.45}
        scale={30}
        blur={2.4}
        far={3}
        resolution={512}
        color="#000000"
      />
      {mode === 'showcase' ? (
        <ShowcaseCamera />
      ) : learn ? (
        <FixedBoardCamera />
      ) : (
        <CameraRig
          onReady={() => {
            setReady(true)
            onReady?.()
          }}
        />
      )}
      <Stage spin={mode === 'showcase'} settled={mode === 'showcase' || ready}>
        <Board showCoordinates={showCoordinates} />
        <Stones
          key={stonesKey}
          moves={shownMoves}
          animateLatest={learn}
          external={mode !== 'play'}
          winLines={learn ? winLines ?? [] : undefined}
        />
        {mode === 'play' ? (
          <>
            <HoverStone enabled={input?.enabled && ready} />
            <LastMoveMarker />
            <Ripples />
            <WinEffect />
            {hintStones?.map((point) => <MatchHintMark key={`${point.x},${point.y}`} point={point} />)}
            {recommendedPoint ? <MatchHintMark point={recommendedPoint} recommendation /> : null}
          </>
        ) : null}
        {learn ? (
          <>
            <HoverStone
              board={input?.board}
              player={input?.player ?? 'black'}
              enabled={input?.enabled ?? false}
            />
            {showLastMove ? <LastMoveMarker moves={shownMoves ?? []} /> : null}
            {showLastMove ? <Ripples moves={shownMoves} /> : null}
            <HintMarker points={hintPoints ?? []} />
            <LearnWinLine lines={winLines ?? []} />
          </>
        ) : null}
        {keyboardPoint ? <HintMarker points={[keyboardPoint]} stationary /> : null}
      </Stage>
      {input && onPoint && ready ? (
        <BoardInput enabled={input.enabled} board={input.board} onPoint={onPoint} onHover={onHover} />
      ) : null}
    </Canvas>
  )
}

function MatchHintMark({ point, recommendation = false }: { point: Point; recommendation?: boolean }) {
  const { x, z } = pointToWorld(point)
  const radius = recommendation ? 0.45 : 0.39
  const sides = recommendation ? 4 : 24
  return (
    <group position={[x, recommendation ? 0.05 : STONE_HEIGHT + 0.025, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh renderOrder={2} raycast={ignoreRaycast}>
        <ringGeometry args={[radius - 0.075, radius + 0.04, sides]} />
        <meshBasicMaterial color="#08362e" depthTest={false} depthWrite={false} transparent toneMapped={false} />
      </mesh>
      <mesh renderOrder={3} raycast={ignoreRaycast}>
        <ringGeometry args={[radius - 0.035, radius, sides]} />
        <meshBasicMaterial color="#82ffe0" depthTest={false} depthWrite={false} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

function FixedBoardCamera() {
  const camera = useThree((state) => state.camera)
  const { width, height } = useThree((state) => state.size)
  useLayoutEffect(() => {
    const distance = defaultCameraDistance(width / Math.max(height, 1))
    camera.position.copy(cameraPosition(0, 89.99, distance))
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
  }, [camera, width, height])
  return null
}

function ObserveContextLoss({ onContextLost }: { onContextLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onContextLost)
    return () => canvas.removeEventListener('webglcontextlost', onContextLost)
  }, [canvas, onContextLost])
  return null
}

function SceneLights({ coarse }: { coarse: boolean }) {
  const map = coarse ? 1024 : 2048
  return (
    <>
      <hemisphereLight args={[COLOR.sky, COLOR.ground, 0.45]} />
      <directionalLight
        castShadow
        position={[7, 12, 6]}
        intensity={2.5}
        color={COLOR.keyLight}
        shadow-mapSize-width={map}
        shadow-mapSize-height={map}
        shadow-camera-near={2}
        shadow-camera-far={36}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-7, 8, -6]} intensity={0.85} color={COLOR.rimLight} />
      <Environment resolution={256} environmentIntensity={0.65} frames={1}>
        <Lightformer form="rect" intensity={2.2} color={COLOR.keyLight} position={[0, 5, 2]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.1} color={COLOR.rimLight} position={[-5, 3, -2]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#ffffff" position={[5, 2.5, -1]} scale={[3, 5, 1]} />
      </Environment>
    </>
  )
}

function Table() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -BOARD_THICKNESS - 0.05, 0]} receiveShadow>
      <circleGeometry args={[40, 72]} />
      <meshStandardMaterial color={COLOR.table} roughness={0.96} metalness={0} />
    </mesh>
  )
}

function ShowcaseCamera() {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  useEffect(() => {
    const distance = defaultCameraDistance(size.width / Math.max(size.height, 1))
    // Leave room for the near corner as the showcase board rotates.
    camera.position.copy(cameraPosition(18, 50, distance * 1.34))
    camera.lookAt(0, 0, 0)
  }, [camera, size.width, size.height])
  return null
}

function Stage({
  spin,
  settled,
  children,
}: {
  spin: boolean
  settled: boolean
  children: ReactNode
}) {
  const ref = useRef<Group>(null)
  const start = useRef(0)
  const restored = useRef(false)
  const reduced = useReducedMotion()
  const restrained = useSettings((state) => state.presentation === 'simple')

  useFrame((_, delta) => {
    const group = ref.current
    if (!group) return
    if (spin && !reduced && !restrained) group.rotation.y += delta * ((Math.PI * 2) / 60)
    if (start.current === 0) start.current = performance.now()
    if (spin || reduced || settled || restored.current) {
      group.position.y = 0
      if (!restored.current) {
        setOpacity(group, 1)
        restored.current = true
      }
      return
    }
    const progress = easeOutCubic(clamp01((performance.now() - start.current) / ANIM.introBoard))
    if (progress >= 1) {
      group.position.y = 0
      setOpacity(group, 1)
      restored.current = true
      return
    }
    group.position.y = -0.6 * (1 - progress)
    setOpacity(group, 0.2 + 0.8 * progress)
  })

  return <group ref={ref}>{children}</group>
}

function setOpacity(group: Group, opacity: number) {
  group.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) writeOpacity(material, opacity)
  })
}

function writeOpacity(material: Material, opacity: number) {
  if (!('opacity' in material)) return
  material.transparent = opacity < 0.999
  material.opacity = opacity
  material.needsUpdate = true
}
