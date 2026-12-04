import { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { BOARD_BEVEL, BOARD_SIDE, BOARD_THICKNESS } from '@/content/board'
import { ignoreRaycast } from '@/utils/raycast'
import { createBoardTexture, createSideTexture } from './texture'

function useTextureSize() {
  const [size, setSize] = useState(() => (window.innerWidth < 768 ? 2048 : 4096))
  useEffect(() => {
    const onResize = () => setSize(window.innerWidth < 768 ? 2048 : 4096)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

export function Board({ showCoordinates }: { showCoordinates: boolean }) {
  const resolution = useTextureSize()
  const gl = useThree((state) => state.gl)
  const texture = useMemo(() => {
    const next = createBoardTexture(resolution, showCoordinates)
    next.anisotropy = gl.capabilities.getMaxAnisotropy()
    return next
  }, [resolution, showCoordinates, gl])
  const side = useMemo(() => {
    const next = createSideTexture()
    next.anisotropy = gl.capabilities.getMaxAnisotropy()
    return next
  }, [gl])

  useEffect(() => () => texture.dispose(), [texture])

  useEffect(() => () => side.dispose(), [side])

  return (
    <group>
      <RoundedBox
        args={[BOARD_SIDE, BOARD_THICKNESS, BOARD_SIDE]}
        radius={BOARD_BEVEL}
        smoothness={4}
        position={[0, -BOARD_THICKNESS / 2, 0]}
        castShadow
        receiveShadow
        raycast={ignoreRaycast}
      >
        <meshStandardMaterial map={side} roughness={0.78} metalness={0.02} color="#ffffff" />
      </RoundedBox>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.006, 0]}
        receiveShadow
        raycast={ignoreRaycast}
      >
        <planeGeometry args={[BOARD_SIDE - 0.04, BOARD_SIDE - 0.04]} />
        <meshStandardMaterial map={texture} roughness={0.55} metalness={0.04} color="#ffffff" />
      </mesh>
    </group>
  )
}
