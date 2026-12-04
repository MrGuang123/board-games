import { describe, expect, it } from 'vitest'
import { hole } from '@/checkers/board'
import { CHECKERS_LESSONS, LESSON_SAMPLES } from '@/content/checkers/lessons'
import { CHECKERS_RECORDS } from '@/content/checkers/records'
import { applyMove, createPosition, targetCount } from '@/checkers/rules'
import { lessonSceneCleared, restorePieces, tryFollow, tryLesson, viewRecord, type PlayScene } from '@/checkers/study'

describe('跳棋课程和棋谱', () => {
  it('每课的示范步合法，例解可以通过，走错不改局面', () => {
    expect(CHECKERS_LESSONS.map((lesson) => lesson.id)).toEqual(['step', 'jump', 'chain', 'bridge', 'camp'])
    for (const lesson of CHECKERS_LESSONS) {
      for (const scene of lesson.scenes) {
        const state = createPosition(scene.pieces, scene.turn, { resolve: false })
        if (scene.role === 'watch') expect(applyMove(state, scene.demo).ok).toBe(true)
      }
    }

    const stepLesson = CHECKERS_LESSONS[0]
    const tryStep = stepLesson.scenes[1] as PlayScene
    const wrong = tryLesson(tryStep, [], { kind: 'jump', from: 'q-3r5', path: ['q-3r3'] })
    expect(wrong.ok).toBe(false)
    expect(tryLesson(tryStep, [], LESSON_SAMPLES.step).done).toBe(true)
    expect(tryLesson(stepLesson.scenes[2] as PlayScene, [], LESSON_SAMPLES.transferStep).done).toBe(true)

    const jumpLesson = CHECKERS_LESSONS[1]
    expect(tryLesson(jumpLesson.scenes[1] as PlayScene, [], LESSON_SAMPLES.jumpOwn).done).toBe(true)
    const jumped = tryLesson(jumpLesson.scenes[2] as PlayScene, [], LESSON_SAMPLES.jumpJade)
    expect(jumped.ok && jumped.state.occupants['q0r-1']).toBe('jade')

    const chain = CHECKERS_LESSONS[2]
    expect(tryLesson(chain.scenes[1] as PlayScene, [], { kind: 'jump', from: 'q0r0', path: ['q2r0'] }).ok).toBe(false)
    expect(tryLesson(chain.scenes[1] as PlayScene, [], LESSON_SAMPLES.chain).done).toBe(true)
    expect(tryLesson(chain.scenes[2] as PlayScene, [], { kind: 'jump', from: 'q-2r0', path: ['q0r0', 'q0r2'] }).done).toBe(true)

    const bridge = CHECKERS_LESSONS[3]
    expect(tryLesson(bridge.scenes[1] as PlayScene, [], LESSON_SAMPLES.bridge).done).toBe(true)
    expect(tryLesson(bridge.scenes[1] as PlayScene, [], LESSON_SAMPLES.bridgeJump).done).toBe(true)
    expect(tryLesson(bridge.scenes[1] as PlayScene, [], { kind: 'step', from: 'q0r0', to: 'q-1r0' }).ok).toBe(false)
    expect(tryLesson(bridge.scenes[2] as PlayScene, [], LESSON_SAMPLES.otherJump).done).toBe(true)
    expect(tryLesson(bridge.scenes[2] as PlayScene, [], { kind: 'jump', from: 'q-2r0', path: ['q-2r2'] }).done).toBe(true)

    const camp = CHECKERS_LESSONS[4]
    expect(tryLesson(camp.scenes[1] as PlayScene, [], LESSON_SAMPLES.campStep).done).toBe(true)
    const inside = createPosition(camp.scenes[1].pieces, 'coral', { resolve: false })
    expect(applyMove(inside, { kind: 'step', from: 'q2r-6', to: 'q2r-4' }).ok).toBe(false)
    const short = camp.scenes[2] as PlayScene
    const first = tryLesson(short, [], LESSON_SAMPLES.enterA)
    expect(first.ok && !first.done).toBe(true)
    if (!first.ok) return
    const second = tryLesson(short, first.events, LESSON_SAMPLES.enterB)
    expect(second.ok && second.done && targetCount(second.state.occupants, 'coral')).toBe(2)
    expect(lessonSceneCleared(short, [])).toBe(false)
    expect(first.ok && lessonSceneCleared(short, first.events)).toBe(false)
    if (second.ok) expect(lessonSceneCleared(short, second.events)).toBe(true)
    const stepped = tryLesson(tryStep, [], LESSON_SAMPLES.step)
    if (stepped.ok) expect(lessonSceneCleared(tryStep, stepped.events)).toBe(true)
  })

  it('棋谱可以逐手重放到声明的结果，跟谱只接受谱着', () => {
    for (const record of CHECKERS_RECORDS) {
      let events: typeof record.moves = []
      let state = restorePieces(record.pieces, record.first, record.first, [])
      expect(state).not.toBeNull()
      for (const step of record.moves) {
        const followed = tryFollow(record, state?.events ?? [], step.move)
        expect(followed.ok, record.id).toBe(true)
        if (!followed.ok) return
        state = followed.state
        events = record.moves
      }
      expect(events.length).toBe(record.moves.length)
      if (record.id === 'ending') {
        expect(state?.status).toBe('won')
        expect(state?.winner).toBe('coral')
      }
      if (record.id === 'enter') {
        expect(Object.entries(state?.occupants ?? []).filter(([id, side]) => side === 'coral' && hole(id).region === 'north')).toHaveLength(2)
      }
    }

    const route = CHECKERS_RECORDS[0]
    expect(tryFollow(route, [], { kind: 'jump', from: 'q0r0', path: ['q2r0'] }).ok).toBe(false)
    const viewed = viewRecord(route, 1, 1)
    expect(viewed.occupants.q2r0).toBe('coral')
    expect(viewed.occupants.q0r0).toBeUndefined()
    expect(viewed.occupants.q2r2).toBeUndefined()
    expect(viewRecord(route, 1, null).occupants.q2r2).toBe('coral')
    expect(viewRecord(route, 0, null).text).toBe(route.summary)
  })
})
