import { PerspectiveCamera, Vector3 } from 'three'
import { BOARD_SIDE, CAMERA_ELEVATION, CAMERA_FOV, VIEW_MARGIN } from '@/content/board'

export function cameraPosition(azimuthDeg: number, elevationDeg: number, distance: number): Vector3 {
  const azimuth = (azimuthDeg * Math.PI) / 180
  const elevation = (elevationDeg * Math.PI) / 180
  return new Vector3(
    Math.sin(azimuth) * Math.cos(elevation) * distance,
    Math.sin(elevation) * distance,
    Math.cos(azimuth) * Math.cos(elevation) * distance,
  )
}

export function defaultCameraDistance(aspect: number): number {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1
  let low = 4
  let high = 80
  if (!boardFits(high, safeAspect)) return high
  for (let step = 0; step < 24; step += 1) {
    const mid = (low + high) / 2
    if (boardFits(mid, safeAspect)) high = mid
    else low = mid
  }
  return high
}

function boardFits(distance: number, aspect: number): boolean {
  const camera = new PerspectiveCamera(CAMERA_FOV, aspect, 0.1, 200)
  camera.position.copy(cameraPosition(0, CAMERA_ELEVATION, distance))
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()

  const half = BOARD_SIDE / 2
  const limit = 1 - VIEW_MARGIN * 2
  const corners = [
    new Vector3(-half, 0, -half),
    new Vector3(-half, 0, half),
    new Vector3(half, 0, -half),
    new Vector3(half, 0, half),
  ]
  return corners.every((corner) => {
    const projected = corner.clone().project(camera)
    return Math.abs(projected.x) <= limit && Math.abs(projected.y) <= limit && projected.z < 1
  })
}
