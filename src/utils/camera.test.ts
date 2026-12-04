import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { BOARD_SIDE, CAMERA_ELEVATION, CAMERA_FOV, VIEW_MARGIN } from '@/content/board'
import { cameraPosition, defaultCameraDistance } from '@/utils/camera'

describe('默认镜头距离', () => {
  it.each([0.56, 1, 1.78])('宽高比 %s 时棋盘完整落在画面内并留边', (aspect) => {
    const distance = defaultCameraDistance(aspect)
    expect(distance).toBeGreaterThan(4)
    const camera = new PerspectiveCamera(CAMERA_FOV, aspect, 0.1, 200)
    camera.position.copy(cameraPosition(0, CAMERA_ELEVATION, distance))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const half = BOARD_SIDE / 2
    const limit = 1 - VIEW_MARGIN * 2
    for (const x of [-half, half]) {
      for (const z of [-half, half]) {
        const projected = new Vector3(x, 0, z).project(camera)
        expect(Math.abs(projected.x)).toBeLessThanOrEqual(limit + 1e-3)
        expect(Math.abs(projected.y)).toBeLessThanOrEqual(limit + 1e-3)
      }
    }
  })
})
