import { useEffect } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { getCell } from '@/game/board'
import type { Cell, Point } from '@/game/types'
import { worldToPoint } from '@/utils/coords'

type BoardInputProps = {
  enabled: boolean
  board: Cell[]
  onPoint: (point: Point | null, pointerId: number) => void
  onHover?: (point: Point | null, pointerType: string) => void
}

export function BoardInput({ enabled, board, onPoint, onHover }: BoardInputProps) {
  const canvas = useThree((state) => state.gl.domElement)

  useEffect(() => {
    if (!enabled) canvas.style.removeProperty('cursor')
    return () => {
      canvas.style.removeProperty('cursor')
    }
  }, [canvas, enabled])

  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    if (event.pointerType === 'touch') return
    const point = enabled ? worldToPoint(event.point.x, event.point.z) : null
    onHover?.(point, event.pointerType)
    if (point) canvas.style.setProperty('cursor', getCell(board, point) ? 'not-allowed' : 'pointer')
    else canvas.style.removeProperty('cursor')
  }

  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    onHover?.(null, event.pointerType)
    canvas.style.removeProperty('cursor')
  }

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.03, 0]}
      onPointerMove={handleMove}
      onPointerOut={handleOut}
      onPointerUp={(event) => {
        onPoint(worldToPoint(event.point.x, event.point.z), event.pointerId)
      }}
    >
      <planeGeometry args={[15, 15]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
