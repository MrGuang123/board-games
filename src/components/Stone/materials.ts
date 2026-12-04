import { MeshPhysicalMaterial, SphereGeometry } from 'three'
import { COLOR, STONE_DIAMETER } from '@/content/board'
import type { Player } from '@/game/types'

let geometry: SphereGeometry | undefined
let black: MeshPhysicalMaterial | undefined
let white: MeshPhysicalMaterial | undefined

export function stoneGeometry() {
  geometry ??= new SphereGeometry(STONE_DIAMETER / 2, 48, 32)
  return geometry
}

export function stoneMaterial(player: Player) {
  if (player === 'black') {
    black ??= new MeshPhysicalMaterial({
      color: COLOR.blackStone,
      roughness: 0.45,
      clearcoat: 0.5,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1,
    })
    return black
  }
  white ??= new MeshPhysicalMaterial({
    color: COLOR.whiteStone,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.1,
  })
  return white
}

export function cloneStoneMaterial(
  player: Player,
  options?: { transparent?: boolean; win?: boolean; winColor?: string },
) {
  const material = stoneMaterial(player).clone()
  if (options?.transparent) {
    material.transparent = true
    material.opacity = 1
    material.depthWrite = false
  }
  if (options?.win) {
    material.emissive.set(options.winColor ?? COLOR.win)
    material.emissiveIntensity = 0
  }
  return material
}
