import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { BOARD_SIDE, BOARD_SIZE, CELL_SIZE, COLOR, STAR_POINTS } from '@/content/board'
import { pointToWorld } from '@/utils/coords'

const COLUMNS = 'ABCDEFGHIJKLMNO'

export function createBoardTexture(size: number, showCoordinates: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法绘制棋盘')
  paintWood(context, size)
  paintVarnish(context, size)
  paintGrid(context, size, showCoordinates)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export function createSideTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法绘制棋盘侧面')
  context.fillStyle = COLOR.woodSide
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let y = 0; y < canvas.height; y += 3) {
    context.strokeStyle = y % 2 === 0 ? '#6E4A28' : '#A97842'
    context.globalAlpha = 0.35
    context.beginPath()
    context.moveTo(0, y)
    context.bezierCurveTo(240, y + 6, 640, y - 8, 1024, y + 2)
    context.stroke()
  }
  context.globalAlpha = 1
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(3, 1)
  texture.needsUpdate = true
  return texture
}

function paintWood(context: CanvasRenderingContext2D, size: number) {
  context.fillStyle = COLOR.wood
  context.fillRect(0, 0, size, size)
  context.globalAlpha = 0.28
  for (let row = 0; row < size; row += 3) {
    const wave = Math.sin(row * 0.018) * 10 + Math.sin(row * 0.004) * 22
    context.strokeStyle = row % 9 === 0 ? COLOR.woodDark : row % 4 === 0 ? COLOR.woodLight : '#C99655'
    context.lineWidth = row % 15 === 0 ? 2.4 : 1
    context.beginPath()
    context.moveTo(0, row + wave)
    for (let x = 0; x <= size; x += 48) {
      context.lineTo(x, row + wave + Math.sin(x * 0.008 + row * 0.02) * 4)
    }
    context.stroke()
  }
  context.globalAlpha = 1
}

function paintVarnish(context: CanvasRenderingContext2D, size: number) {
  const glow = context.createRadialGradient(
    size * 0.42,
    size * 0.38,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.72,
  )
  glow.addColorStop(0, 'rgba(255, 244, 220, 0.2)')
  glow.addColorStop(0.55, 'rgba(255, 255, 255, 0)')
  glow.addColorStop(1, 'rgba(70, 36, 8, 0.16)')
  context.fillStyle = glow
  context.fillRect(0, 0, size, size)
}

function worldToCanvas(worldX: number, worldZ: number, size: number) {
  return {
    px: ((worldX + BOARD_SIDE / 2) / BOARD_SIDE) * size,
    py: ((worldZ + BOARD_SIDE / 2) / BOARD_SIDE) * size,
  }
}

function paintGrid(context: CanvasRenderingContext2D, size: number, showCoordinates: boolean) {
  const unit = size / BOARD_SIDE
  context.strokeStyle = COLOR.line
  context.lineCap = 'square'
  for (let index = 0; index < BOARD_SIZE; index += 1) {
    const outer = index === 0 || index === BOARD_SIZE - 1
    context.lineWidth = (outer ? 0.06 : 0.03) * unit
    const along = (index - 7) * CELL_SIZE
    const across = (7 - index) * CELL_SIZE
    const rowStart = worldToCanvas(-7, across, size)
    const rowEnd = worldToCanvas(7, across, size)
    context.beginPath()
    context.moveTo(rowStart.px, rowStart.py)
    context.lineTo(rowEnd.px, rowEnd.py)
    context.stroke()

    const columnStart = worldToCanvas(along, 7, size)
    const columnEnd = worldToCanvas(along, -7, size)
    context.beginPath()
    context.moveTo(columnStart.px, columnStart.py)
    context.lineTo(columnEnd.px, columnEnd.py)
    context.stroke()
  }

  context.fillStyle = COLOR.line
  for (const star of STAR_POINTS) {
    const world = pointToWorld(star)
    const { px, py } = worldToCanvas(world.x, world.z, size)
    context.beginPath()
    context.arc(px, py, 0.07 * unit, 0, Math.PI * 2)
    context.fill()
  }

  if (!showCoordinates) return
  context.fillStyle = COLOR.coordinate
  context.font = `600 ${Math.round(0.36 * unit)}px "Songti SC", "STSong", serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  for (let index = 0; index < BOARD_SIZE; index += 1) {
    const column = (index - 7) * CELL_SIZE
    const near = worldToCanvas(column, 7.62, size)
    const far = worldToCanvas(column, -7.62, size)
    const letter = COLUMNS[index] ?? ''
    context.fillText(letter, near.px, near.py)
    context.fillText(letter, far.px, far.py)

    const row = (7 - index) * CELL_SIZE
    const left = worldToCanvas(-7.62, row, size)
    const right = worldToCanvas(7.62, row, size)
    const label = String(index + 1)
    context.fillText(label, left.px, left.py)
    context.fillText(label, right.px, right.py)
  }
}
