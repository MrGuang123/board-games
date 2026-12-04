import { describe, expect, it } from 'vitest'
import { COACH_LESSONS, LESSONS, lessonById, orderedRecords, recordById, sceneById } from '@/content/learn'
import { formatPoint, parsePoint } from '@/game/notation'
import { placeStone } from '@/game/rules'
import type { GameState, Point } from '@/game/types'
import { LEARN_STORAGE_KEY, emptyProgress, loadProgress, markComplete, parseProgress, parseStored, saveProgress } from '@/learn/progress'
import { restoreCheckpoint, toCheckpoint } from '@/learn/checkpoint'
import {
  canonicalMoves,
  goToScene,
  isFinished,
  placeStudent,
  proceed,
  replayNotations,
  requestHint,
  startFollow,
  startPractice,
  startScene,
  startWatch,
  stepBack,
  type LearnSession,
} from '@/learn/session'
import type { Lesson } from '@/learn/types'

function at(notation: string): Point {
  const point = parsePoint(notation)
  if (!point) throw new Error(`无法解析坐标 ${notation}`)
  return point
}

function play(state: GameState, notation: string): GameState {
  const result = placeStone(state, at(notation))
  if (!result.ok) throw new Error(`${notation} 被拒绝：${result.reason}`)
  return result.state
}

function mustLesson(id: string): Lesson {
  const lesson = lessonById(id)
  if (!lesson) throw new Error(`缺少课程 ${id}`)
  return lesson
}

function lineOf(session: LearnSession, lesson: Lesson): Point {
  const scene = lesson.scenes[session.sceneIndex]
  const step = scene?.steps[session.stepIndex]
  if (!scene || !step || step.kind !== 'student') throw new Error('当前不是学生步')
  const move = canonicalMoves(scene)[session.stepIndex]
  if (!move || move.player !== 'black') throw new Error('谱着对不上')
  return move.point
}

function playLine(session: LearnSession, lesson: Lesson): LearnSession {
  const result = placeStudent(session, lesson, lineOf(session, lesson))
  expect(result.kind).toBe('correct')
  return result.session
}

describe('学棋场面', () => {
  it('LT1 每一课、每一谱的 setup 都能走完且轮到黑棋', () => {
    for (const lesson of LESSONS) {
      for (const scene of lesson.scenes) {
        const state = startScene(scene)
        expect(state.moves).toHaveLength(scene.position ? scene.position.black.length + scene.position.white.length : scene.setup.length)
        expect(state.currentPlayer).toBe('black')
        expect(state.status).toBe('playing')
      }
    }
    for (const record of orderedRecords()) {
      const lesson = mustLesson(record.lessonId)
      const scene = sceneById(lesson, record.sceneId)
      expect(scene).toBeTruthy()
      const state = startScene(scene!)
      expect(state.currentPlayer).toBe('black')
      expect(state.status).toBe('playing')
    }
  })

  it('LT2 每条谱着按数据走完，胜负与表一致', () => {
    for (const record of orderedRecords()) {
      const lesson = mustLesson(record.lessonId)
      const scene = sceneById(lesson, record.sceneId)
      if (!scene) throw new Error(record.id)
      let session = startWatch(lesson, scene, record)
      const total = canonicalMoves(scene).length
      for (let index = 0; index < total; index += 1) {
        expect(session.state.status).toBe('playing')
        session = proceed(session, lesson)
      }
      expect(isFinished(session, lesson)).toBe(true)
      if (record.result === 'black-win' || record.result === 'white-win') {
        expect(session.state.status).toBe('won')
        expect(session.state.winner).toBe(record.result === 'black-win' ? 'black' : 'white')
      } else {
        expect(session.state.status).toBe(record.result)
        expect(session.state.winner).toBeNull()
      }
    }
  })

  it('LT3 two-threats 另一支 H8、I8、H5、H4、H9 黑胜', () => {
    const lesson = mustLesson('two-threats')
    let session = startPractice(lesson)
    session = playLine(session, lesson)
    session = proceed(session, lesson)
    session = proceed(session, lesson)
    const branched = placeStudent(session, lesson, at('H5'))
    expect(branched.kind).toBe('correct')
    session = proceed(branched.session, lesson)
    session = proceed(session, lesson)
    expect(formatPoint(session.state.moves.at(-1)!.point)).toBe('H4')
    const win = placeStudent(session, lesson, at('H9'))
    expect(win.kind).toBe('correct')
    expect(win.session.state.status).toBe('won')
    expect(win.session.state.winner).toBe('black')
  })

  it('LT4 两条活四分支都获胜，开局可以按指定示范走', () => {
    const liveFour = mustLesson('live-four')
    const started = startPractice(liveFour)
    for (const [first, blocked, last] of [['E8', 'D8', 'I8'], ['I8', 'J8', 'E8']] as const) {
      const setup = placeStudent(started, liveFour, at(first))
      expect(setup.kind).toBe('correct')
      const white = proceed(proceed(setup.session, liveFour), liveFour)
      expect(white.state.moves.at(-1)?.point).toEqual(at(blocked))
      const won = placeStudent(white, liveFour, at(last))
      expect(won.session.state.winner).toBe('black')
    }
    const also = placeStudent(started, liveFour, at('C1'))
    expect(also.kind).toBe('wrong')
    expect(also.session.state).toBe(started.state)
    expect(placeStudent(started, liveFour, at('E8')).kind).toBe('correct')

    const opening = mustLesson('opening')
    let session = startPractice(opening)
    session = playLine(session, opening)
    session = proceed(session, opening)
    session = proceed(session, opening)
    expect(session.phase).toBe('student')
    expect(formatPoint(lineOf(session, opening))).toBe('G8')
    const missed = placeStudent(session, opening, at('I8'))
    expect(missed.kind).toBe('wrong')
    expect(missed.session.state).toBe(session.state)
    const far = placeStudent(session, opening, at('C1'))
    expect(far.kind).toBe('wrong')
    expect(far.session.state).toBe(session.state)
    expect(placeStudent(session, opening, at('G8')).kind).toBe('correct')
  })

  it('LT5 live-three 防守接受 F8 和 J8，拒绝 E8', () => {
    const lesson = mustLesson('live-three')
    let session = startPractice(lesson)
    session = playLine(session, lesson)
    session = proceed(session, lesson)
    expect(session.sceneIndex).toBe(1)
    const refused = placeStudent(session, lesson, at('E8'))
    expect(refused.kind).toBe('wrong')
    expect(refused.session.state).toBe(session.state)
    expect(placeStudent(session, lesson, at('F8')).kind).toBe('correct')
    expect(placeStudent(session, lesson, at('J8')).kind).toBe('correct')

    const record = recordById('rec-live-three')
    const scene = sceneById(lesson, 'block')
    if (!record || !scene) throw new Error('缺少挡活三谱')
    const follow = startFollow(lesson, scene, record)
    expect(placeStudent(follow, lesson, at('J8')).kind).toBe('correct')
    expect(placeStudent(follow, lesson, at('E8')).session.state).toBe(follow.state)
  })

  it('LT6 同一学生步连续两次走错，第二次才标出可下点', () => {
    const lesson = mustLesson('sleep-three')
    const session = startPractice(lesson)
    const first = placeStudent(session, lesson, at('H8'))
    expect(first.kind).toBe('wrong')
    expect(first.session.hints).toEqual([])
    expect(first.session.state).toBe(session.state)
    const second = placeStudent(first.session, lesson, at('A2'))
    expect(second.kind).toBe('wrong')
    expect(second.session.hints.map(formatPoint).sort()).toEqual(['F5', 'J5'])
    expect(second.session.state).toBe(session.state)

    const connect = mustLesson('connect-five')
    let next = startPractice(connect)
    next = placeStudent(next, connect, at('A2')).session
    next = placeStudent(next, connect, at('C2')).session
    expect(next.mistakes).toBe(2)
    next = playLine(next, connect)
    expect(next.mistakes).toBe(0)
    expect(next.hints).toEqual([])
    next = proceed(next, connect)
    const reset = placeStudent(next, connect, at('A2'))
    expect(reset.session.mistakes).toBe(1)
    expect(reset.session.hints).toEqual([])
  })

  it('LT7 迁移旧版进度并过滤损坏记录', () => {
    const fresh = emptyProgress()
    expect(parseProgress(null)).toEqual(fresh)
    expect(parseProgress(undefined)).toEqual(fresh)
    expect(parseProgress('five-in-a-row:learn')).toEqual(fresh)
    expect(parseProgress([])).toEqual(fresh)
    expect(parseProgress({})).toEqual(fresh)
    expect(parseProgress({ version: 1 })).toEqual(fresh)
    expect(parseProgress({ version: 1, completedLessonIds: [] })).toEqual(fresh)
    expect(parseProgress({ version: 3, completedLessonIds: ['connect-five'], completedRecordIds: [] })).toEqual(fresh)
    expect(parseProgress({ version: 1, completedLessonIds: 'connect-five', completedRecordIds: [] })).toEqual(fresh)
    expect(parseProgress({ version: 1, completedLessonIds: [1], completedRecordIds: [] })).toEqual(fresh)
    expect(parseStored('{')).toEqual(fresh)
    expect(parseStored(null)).toEqual(fresh)
    expect(parseProgress({ version: 1, completedLessonIds: ['connect-five'], completedRecordIds: ['rec-opening'] })).toEqual({
      ...fresh,
      completedLessonIds: ['connect-five'],
      completedRecordIds: ['rec-opening'],
    })

    const memory = new Map<string, string>()
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    }
    saveProgress({ ...fresh, completedLessonIds: ['opening'], completedRecordIds: ['rec-opening'] }, storage)
    expect(memory.has(LEARN_STORAGE_KEY)).toBe(true)
    expect(loadProgress(storage).completedLessonIds).toEqual(['opening'])
    memory.set(LEARN_STORAGE_KEY, '{')
    expect(loadProgress(storage)).toEqual(fresh)
  })

  it('LT8 不挡四的后果是白棋获胜', () => {
    const cases = [
      { lesson: 'block-four', scene: 'row', answer: 'H8' },
      { lesson: 'block-four', scene: 'column', answer: 'H8' },
      { lesson: 'block-diagonal', scene: 'diag', answer: 'H8' },
      { lesson: 'block-diagonal', scene: 'diag-alt', answer: 'D8' },
    ]
    for (const item of cases) {
      const scene = sceneById(mustLesson(item.lesson), item.scene)
      if (!scene) throw new Error(item.scene)
      let state = startScene(scene)
      state = play(state, 'C1')
      expect(state.status).toBe('playing')
      state = play(state, item.answer)
      expect(state.status).toBe('won')
      expect(state.winner).toBe('white')
    }
  })

  it('LT9 live-three 下 E8 后不挡，白棋仍能获胜', () => {
    const scene = sceneById(mustLesson('live-three'), 'block')
    if (!scene) throw new Error('缺少场面')
    let state = replayNotations(scene.setup)
    state = play(state, 'E8')
    state = play(state, 'F8')
    expect(state.status).toBe('playing')
    state = play(state, 'O15')
    state = play(state, 'J8')
    expect(state.status).toBe('won')
    expect(state.winner).toBe('white')
  })

  it('跟谱停在这一谱，不进入课里的下一场面', () => {
    const record = recordById('rec-block-row')
    const lesson = mustLesson('block-four')
    const scene = sceneById(lesson, 'row')
    if (!record || !scene) throw new Error('缺少挡住横着的四')
    const placed = placeStudent(startFollow(lesson, scene, record), lesson, at('H8'))
    expect(placed.kind).toBe('correct')
    expect(isFinished(placed.session, lesson)).toBe(true)
    const next = proceed(placed.session, lesson)
    expect(next.sceneId).toBe('row')
    expect(next.state.moves).toHaveLength(startScene(scene).moves.length + 1)
  })

  it('每课按谱着可以走完', () => {
    for (const lesson of [...LESSONS, ...COACH_LESSONS]) {
      let session = startPractice(lesson)
      let guard = 0
      while (!isFinished(session, lesson) && guard < 40) {
        guard += 1
        session = session.phase === 'student' ? playLine(session, lesson) : proceed(session, lesson)
      }
      expect(isFinished(session, lesson)).toBe(true)
    }
  })

  it('启蒙课处理空盘落子、占用提示与轮流行棋', () => {
    const first = mustLesson('first-move')
    const firstMove = playLine(startPractice(first), first)
    expect(firstMove.state.currentPlayer).toBe('white')
    const empty = proceed(firstMove, first)
    const occupied = placeStudent(empty, first, at('H8'))
    expect(occupied.kind).toBe('occupied')
    expect(occupied.session.mistakes).toBe(0)
    expect(placeStudent(empty, first, at('C1')).kind).toBe('correct')
    const turns = mustLesson('take-turns')
    const whiteTurn = proceed(playLine(startPractice(turns), turns), turns)
    expect(whiteTurn.phase).toBe('white')
    expect(placeStudent(whiteTurn, turns, at('A1')).kind).toBe('ignored')
    expect(proceed(whiteTurn, turns).state.currentPlayer).toBe('black')
  })

  it('四向两端都可以成五，换题无需提示才能独立通过', () => {
    const lesson = mustLesson('connect-five')
    const start = startPractice(lesson)
    const wins = [['C8', 'H8'], ['H3', 'H8'], ['C3', 'H8'], ['D8', 'I3']]
    for (const [index, pair] of wins.entries()) {
      const current = goToScene(start, lesson, index)
      for (const point of pair) expect(placeStudent(current, lesson, at(point)).session.state.winner).toBe('black')
    }
    const longLine = goToScene(start, lesson, 4)
    const result = playLine(longLine, lesson)
    expect(result.state.winLines[0]).toHaveLength(6)
    expect(result.independent).toBe(true)
    expect(playLine(requestHint(longLine, lesson), lesson).independent).toBe(false)
    const defense = mustLesson('block-four')
    const relocated = goToScene(startPractice(defense), defense, 3)
    expect(placeStudent(relocated, defense, at('A1')).kind).toBe('wrong')
    expect(placeStudent(relocated, defense, at('H9')).session.independent).toBe(true)
  })

  it('恢复所选分支、看谱回退位置和无效检查点', () => {
    const live = mustLesson('live-four')
    const start = startPractice(live)
    const afterWhite = proceed(proceed(placeStudent(start, live, at('I8')).session, live), live)
    expect(restoreCheckpoint(start, live, toCheckpoint(afterWhite, live))).toEqual(afterWhite)
    expect(restoreCheckpoint(start, live, { ...toCheckpoint(afterWhite, live), moves: ['A1'] })).toEqual(start)
    const record = recordById('rec-opening')!
    const opening = mustLesson(record.lessonId)
    const watch = startWatch(opening, opening.scenes[0]!, record)
    const movedBack = stepBack(proceed(proceed(proceed(watch, opening), opening), opening), opening)
    expect(restoreCheckpoint(watch, opening, toCheckpoint(movedBack, opening))).toEqual(movedBack)
  })

  it('单独保存看过、跟过和旧谱完成标记', () => {
    const progress = parseProgress({ version: 1, completedLessonIds: [], completedRecordIds: ['rec-opening'] })
    const watched = markComplete(progress, { mode: 'watch', id: 'rec-game-missed-block' }, false)
    const followed = markComplete(watched, { mode: 'follow', id: 'rec-opening' }, false)
    expect(followed.completedRecordIds).toEqual(['rec-opening'])
    expect(followed.watchedRecordIds).toEqual(['rec-game-missed-block'])
    expect(followed.followedRecordIds).toEqual(['rec-opening'])
    const parsed = parseProgress({ ...followed, checkpoints: { 'watch:rec-opening': { moves: ['X99'] } } })
    expect(parsed.checkpoints).toEqual({})
  })

  it('完整谱可以跟到结果，短局悔棋恢复白棋回复前的局面', () => {
    for (const record of orderedRecords().filter((item) => item.kind === 'game')) {
      const lesson = mustLesson(record.lessonId)
      const scene = sceneById(lesson, record.sceneId)!
      let session = startFollow(lesson, scene, record)
      for (let index = 0; index < 35 && !isFinished(session, lesson); index += 1) {
        session = session.phase === 'student' ? playLine(session, lesson) : proceed(session, lesson)
      }
      expect(isFinished(session, lesson)).toBe(true)
      expect(session.state.winner).toBe(record.result === 'white-win' ? 'white' : 'black')
    }
    const coach = mustLesson('coach-block')
    const start = startPractice(coach)
    const advanced = proceed(proceed(playLine(start, coach), coach), coach)
    expect(stepBack(advanced, coach)).toEqual(start)
  })
})
