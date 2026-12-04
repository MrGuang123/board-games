import { describe, expect, it } from 'vitest'
import { XIANGQI_LESSONS } from '@/content/xiangqi/lessons'
import { applyMove, legalMoves } from '@/xiangqi/rules'
import { restoreLesson, tryLesson } from '@/xiangqi/study'

describe('象棋课程', () => {
  it('示范着法合法，亲手解题至少有一个被接受的合法着', () => {
    for (const lesson of XIANGQI_LESSONS) {
      for (const scene of lesson.scenes) {
        const state = restoreLesson(scene, [])
        expect(state?.status, scene.id).toBe('playing')
        if (!state) continue
        if (scene.role === 'watch') {
          const applied = applyMove(state, scene.demo)
          expect(applied.ok, scene.id).toBe(true)
          continue
        }
        const accepted = legalMoves(state).filter((move) => {
          const applied = applyMove(state, move)
          return applied.ok && scene.accept(move, state, applied.state)
        })
        expect(accepted.length, scene.id).toBeGreaterThan(0)
        const result = tryLesson(scene, [], accepted[0])
        expect(result.ok, scene.id).toBe(true)
      }
    }
  })

  it('炮的吃子只接受隔子吃，应将题接受每一种合法解', () => {
    const cannon = XIANGQI_LESSONS[1].scenes.find((scene) => scene.id === 'play-cannon')
    const safety = XIANGQI_LESSONS[2].scenes.find((scene) => scene.id === 'cannon-check')
    if (cannon?.role !== 'play' || safety?.role !== 'play') throw new Error('课程场景缺失')
    const cannonState = restoreLesson(cannon, [])
    if (!cannonState) throw new Error('炮的局面无效')
    const quiet = legalMoves(cannonState).find((move) => move.to.rank !== 2)
    expect(quiet).toBeTruthy()
    if (quiet) expect(tryLesson(cannon, [], quiet).ok).toBe(false)

    const safetyState = restoreLesson(safety, [])
    if (!safetyState) throw new Error('应将局面无效')
    const escapes = legalMoves(safetyState)
    expect(escapes.length).toBeGreaterThan(1)
    for (const move of escapes) expect(tryLesson(safety, [], move).ok).toBe(true)
  })
})