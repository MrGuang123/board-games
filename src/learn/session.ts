import { BOARD_SIZE } from '@/content/board'
import { createInitialState, getCell, isInside, toIndex } from '@/game/board'
import { formatPoint, parsePoint } from '@/game/notation'
import { findWinLines, placeStone, undoMove } from '@/game/rules'
import type { GameState, Player, Point } from '@/game/types'
import type { Lesson, Scene, StudentStep, WhiteStep } from '@/learn/types'

export type LearnMode = 'practice' | 'watch' | 'follow'
export type LearnPhase = 'student' | 'correct' | 'white' | 'demo' | 'done'

export type LearnSession = {
  lessonId: string
  sceneId: string
  sceneIndex: number
  recordId: string | null
  title: string
  summary: string
  mode: LearnMode
  stepIndex: number
  state: GameState
  phase: LearnPhase
  mistakes: number
  hints: Point[]
  cursor: number
  usedHint: boolean
  independent: boolean
}

export type StudentPlace =
  | { kind: 'ignored'; session: LearnSession }
  | { kind: 'occupied'; session: LearnSession }
  | { kind: 'wrong'; session: LearnSession }
  | { kind: 'correct'; session: LearnSession }

type ScriptMove = { point: Point; player: Player; stepIndex: number }

function mustPoint(notation: string): Point {
  const point = parsePoint(notation)
  if (!point) throw new Error(`无效坐标 ${notation}`)
  return point
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

export function replayNotations(notations: readonly string[], start = createInitialState()): GameState {
  let state = start
  for (const notation of notations) {
    const result = placeStone(state, mustPoint(notation))
    if (!result.ok) throw new Error(`${notation} 无法落下：${result.reason}`)
    state = result.state
  }
  return state
}

export function startScene(scene: Scene): GameState {
  if (!scene.position) return replayNotations(scene.setup)
  const state = createInitialState()
  const { black, white, next } = scene.position
  for (const player of ['black', 'white'] as const) {
    for (const notation of player === 'black' ? black : white) {
      const point = mustPoint(notation)
      if (getCell(state.board, point)) throw new Error(`教学摆棋重复：${notation}`)
      state.board[toIndex(point)] = player
      state.moves.push({ point, player })
    }
  }
  if (state.moves.some(({ point }) => findWinLines(state.board, point).length > 0)) {
    throw new Error(`教学局面已经成五：${scene.id}`)
  }
  state.currentPlayer = next
  return state
}

function setupLength(scene: Scene): number {
  const position = scene.position
  return position ? position.black.length + position.white.length : scene.setup.length
}

function sceneAt(lesson: Lesson, session: LearnSession): Scene {
  const scene = lesson.scenes[session.sceneIndex]
  if (!scene) throw new Error('场面不存在')
  return scene
}

function lastAfterSetup(state: GameState, player: Player, setupCount: number): Point | null {
  for (let index = state.moves.length - 1; index >= setupCount; index -= 1) {
    const move = state.moves[index]
    if (move?.player === player) return move.point
  }
  return null
}

function choiceFor(step: StudentStep, lastWhite: Point | null): { points: Point[]; line: Point; hint: string } {
  if (step.accept.kind === 'fixed') {
    return {
      points: step.accept.points.map(mustPoint),
      line: mustPoint(step.accept.line),
      hint: step.hint,
    }
  }
  if (!lastWhite) throw new Error('缺少白棋应手')
  const key = formatPoint(lastWhite)
  const choice = step.accept.choices.find((item) => item.white === key)
  if (!choice) throw new Error(`没有对应白棋 ${key}`)
  return {
    points: choice.points.map(mustPoint),
    line: mustPoint(choice.line),
    hint: choice.hint,
  }
}

function whitePoint(step: WhiteStep, lastStudent: Point | null): Point {
  if (step.reply.kind === 'fixed') return mustPoint(step.reply.point)
  if (!lastStudent) throw new Error('缺少学生着法')
  const key = formatPoint(lastStudent)
  const choice = step.reply.choices.find((item) => item.student === key)
  if (!choice) throw new Error(`白棋没有对应 ${key} 的应手`)
  return mustPoint(choice.point)
}

export function canonicalMoves(scene: Scene): ScriptMove[] {
  let state = startScene(scene)
  const setupCount = setupLength(scene)
  const plays: ScriptMove[] = []
  for (let index = 0; index < scene.steps.length; index += 1) {
    const step = scene.steps[index]
    if (!step) continue
    if (step.kind === 'student') {
      const line = choiceFor(step, lastAfterSetup(state, 'white', setupCount)).line
      const result = placeStone(state, line)
      if (!result.ok) throw new Error(`谱着 ${formatPoint(line)} 无法落下`)
      state = result.state
      plays.push({ point: line, player: 'black', stepIndex: index })
    } else {
      const lastStudent = lastAfterSetup(state, 'black', setupCount)
      const point = whitePoint(step, lastStudent)
      const result = placeStone(state, point)
      if (!result.ok) throw new Error(`白棋 ${formatPoint(point)} 无法落下`)
      state = result.state
      plays.push({ point, player: 'white', stepIndex: index })
    }
  }
  return plays
}

function phaseFor(scene: Scene, stepIndex: number, mode: LearnMode): LearnPhase {
  const step = scene.steps[stepIndex]
  if (!step) return 'done'
  if (step.kind === 'white') return 'white'
  return mode === 'follow' && step.critical === false ? 'demo' : 'student'
}

function blank(
  lesson: Lesson,
  scene: Scene,
  sceneIndex: number,
  mode: LearnMode,
  title: string,
  summary: string,
  recordId: string | null,
): LearnSession {
  return {
    lessonId: lesson.id,
    sceneId: scene.id,
    sceneIndex,
    recordId,
    title,
    summary,
    mode,
    stepIndex: 0,
    state: startScene(scene),
    phase: mode === 'watch' ? 'student' : phaseFor(scene, 0, mode),
    mistakes: 0,
    hints: [],
    cursor: 0,
    usedHint: false,
    independent: false,
  }
}

export function startPractice(lesson: Lesson): LearnSession {
  const scene = lesson.scenes[0]
  if (!scene) throw new Error('课程没有场面')
  return blank(lesson, scene, 0, 'practice', lesson.title, lesson.summary, null)
}

export function startWatch(
  lesson: Lesson,
  scene: Scene,
  record: { id: string; title: string; summary: string },
): LearnSession {
  const sceneIndex = Math.max(0, lesson.scenes.findIndex((item) => item.id === scene.id))
  return blank(lesson, scene, sceneIndex, 'watch', record.title, record.summary, record.id)
}

export function startFollow(
  lesson: Lesson,
  scene: Scene,
  record: { id: string; title: string; summary: string },
): LearnSession {
  const sceneIndex = Math.max(0, lesson.scenes.findIndex((item) => item.id === scene.id))
  return blank(lesson, scene, sceneIndex, 'follow', record.title, record.summary, record.id)
}

export function restartSession(session: LearnSession, lesson: Lesson): LearnSession {
  if (session.mode === 'practice') return startPractice(lesson)
  const scene = lesson.scenes.find((item) => item.id === session.sceneId)
  if (!scene || !session.recordId) return session
  const record = { id: session.recordId, title: session.title, summary: session.summary }
  return session.mode === 'watch' ? startWatch(lesson, scene, record) : startFollow(lesson, scene, record)
}

function currentChoice(session: LearnSession, lesson: Lesson): { points: Point[]; line: Point; hint: string } | null {
  const scene = sceneAt(lesson, session)
  const step = scene.steps[session.stepIndex]
  if (!step || step.kind !== 'student') return null
  return choiceFor(step, lastAfterSetup(session.state, 'white', setupLength(scene)))
}

function emptyPoints(state: GameState): Point[] {
  return state.board.flatMap((cell, index) =>
    cell === null ? [{ x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) }] : [],
  )
}

function winsWith(state: GameState, point: Point): boolean {
  const placed = placeStone(state, point)
  return placed.ok && placed.state.status === 'won'
}

function satisfiesGoal(state: GameState, point: Point, goal: NonNullable<StudentStep['goal']>): boolean {
  if (goal === 'empty') return true
  if (goal === 'win') return winsWith(state, point)
  const placed = placeStone(state, point)
  return placed.ok && placed.state.status !== 'won' && !emptyPoints(placed.state).some((reply) => winsWith(placed.state, reply))
}

function hintPoints(session: LearnSession, lesson: Lesson): Point[] {
  const step = sceneAt(lesson, session).steps[session.stepIndex]
  const choice = currentChoice(session, lesson)
  if (step?.kind !== 'student' || !choice) return []
  if (step.goal && step.goal !== 'empty' && session.mode === 'practice') {
    const goal = step.goal
    return emptyPoints(session.state).filter((point) => satisfiesGoal(session.state, point, goal))
  }
  return choice.points
}

export function requestHint(session: LearnSession, lesson: Lesson): LearnSession {
  if (session.mode === 'watch' || session.phase !== 'student') return session
  const mistakes = Math.min(session.mistakes + 1, 2)
  return { ...session, mistakes, usedHint: true, hints: mistakes === 2 ? hintPoints(session, lesson) : [] }
}

export function activeHintPoints(session: LearnSession, lesson: Lesson): Point[] {
  if (session.mode === 'watch' || session.phase !== 'student') return []
  const step = sceneAt(lesson, session).steps[session.stepIndex]
  return step?.kind === 'student' && step.showPoints ? hintPoints(session, lesson) : session.hints
}

export function playedMoves(session: LearnSession, lesson: Lesson) {
  return session.state.moves.slice(setupLength(sceneAt(lesson, session)))
}

export function placeStudent(session: LearnSession, lesson: Lesson, point: Point): StudentPlace {
  if (session.mode === 'watch' || session.phase !== 'student') return { kind: 'ignored', session }
  if (!isInside(point)) return { kind: 'ignored', session }
  if (getCell(session.state.board, point)) return { kind: 'occupied', session }
  const scene = sceneAt(lesson, session)
  const step = scene.steps[session.stepIndex]
  const choice = currentChoice(session, lesson)
  if (step?.kind !== 'student' || !choice) return { kind: 'ignored', session }
  const correct = step.goal && session.mode === 'practice'
    ? satisfiesGoal(session.state, point, step.goal)
    : choice.points.some((item) => samePoint(item, point))
  if (!correct) {
    return { kind: 'wrong', session: requestHint(session, lesson) }
  }
  const placed = placeStone(session.state, point)
  if (!placed.ok) return { kind: 'occupied', session }
  return {
    kind: 'correct',
    session: {
      ...session,
      state: placed.state,
      phase: 'correct',
      mistakes: 0,
      hints: [],
      independent: session.independent || (scene.independent === true && !session.usedHint),
    },
  }
}

export function goToScene(session: LearnSession, lesson: Lesson, sceneIndex: number): LearnSession {
  const scene = lesson.scenes[sceneIndex]
  if (!scene) return { ...session, phase: 'done' }
  return {
    ...session,
    sceneId: scene.id,
    sceneIndex,
    stepIndex: 0,
    state: startScene(scene),
    phase: phaseFor(scene, 0, session.mode),
    mistakes: 0,
    hints: [],
    usedHint: false,
  }
}

function playScripted(session: LearnSession, lesson: Lesson): LearnSession {
  const scene = sceneAt(lesson, session)
  const play = currentScriptedPlay(session, lesson)
  if (!play) return session
  const placed = placeStone(session.state, play.point)
  if (!placed.ok) throw new Error(`示范 ${formatPoint(play.point)} 无法落下：${placed.reason}`)
  const next = session.stepIndex + 1
  if (next >= scene.steps.length) {
    return { ...session, state: placed.state, phase: 'done', mistakes: 0, hints: [] }
  }
  return {
    ...session,
    state: placed.state,
    stepIndex: next,
    phase: phaseFor(scene, next, session.mode),
    mistakes: 0,
    hints: [],
  }
}

function advanceFromCorrect(session: LearnSession, lesson: Lesson): LearnSession {
  const scene = sceneAt(lesson, session)
  const next = session.stepIndex + 1
  if (next < scene.steps.length) {
    return {
      ...session,
      stepIndex: next,
      phase: phaseFor(scene, next, session.mode),
      mistakes: 0,
      hints: [],
    }
  }
  if (session.mode === 'practice' && session.sceneIndex + 1 < lesson.scenes.length) {
    return goToScene(session, lesson, session.sceneIndex + 1)
  }
  return { ...session, phase: 'done', mistakes: 0, hints: [] }
}

function watchForward(session: LearnSession, lesson: Lesson): LearnSession {
  const scene = sceneAt(lesson, session)
  const plays = canonicalMoves(scene)
  const play = plays[session.cursor]
  if (!play) return session
  const placed = placeStone(session.state, play.point)
  if (!placed.ok) throw new Error(`看谱 ${formatPoint(play.point)} 无法落下`)
  const cursor = session.cursor + 1
  return {
    ...session,
    state: placed.state,
    cursor,
    stepIndex: play.stepIndex,
    phase: cursor >= plays.length ? 'done' : 'student',
    mistakes: 0,
    hints: [],
  }
}

export function proceed(session: LearnSession, lesson: Lesson): LearnSession {
  if (session.mode === 'watch') return watchForward(session, lesson)
  if (session.phase === 'correct') return advanceFromCorrect(session, lesson)
  if (session.phase === 'white' || session.phase === 'demo') return playScripted(session, lesson)
  return session
}

function lastPracticeMove(scene: Scene, session: LearnSession): number | null {
  for (let index = session.state.moves.length - setupLength(scene) - 1; index >= 0; index -= 1) {
    const step = scene.steps[index]
    if (step?.kind === 'student' && (session.mode !== 'follow' || step.critical !== false)) return index
  }
  return null
}

function undoTo(state: GameState, count: number, floor: number): GameState {
  let next = state
  for (let index = 0; index < count; index += 1) {
    if (next.moves.length <= floor) break
    next = undoMove(next)
  }
  return next
}

function followBack(session: LearnSession, lesson: Lesson): LearnSession {
  const scene = sceneAt(lesson, session)
  const floor = setupLength(scene)
  const previous = lastPracticeMove(scene, session)
  if (previous === null) return session
  return {
    ...session,
    state: undoTo(session.state, session.state.moves.length - floor - previous, floor),
    phase: 'student',
    stepIndex: previous,
    mistakes: 0,
    hints: [],
  }
}

function watchBack(session: LearnSession, lesson: Lesson): LearnSession {
  if (session.cursor <= 0) return session
  const scene = sceneAt(lesson, session)
  const plays = canonicalMoves(scene)
  const cursor = session.cursor - 1
  const play = plays[cursor - 1]
  return {
    ...session,
    state: undoMove(session.state),
    cursor,
    stepIndex: play?.stepIndex ?? 0,
    phase: 'student',
    mistakes: 0,
    hints: [],
  }
}

export function stepBack(session: LearnSession, lesson: Lesson): LearnSession {
  if (session.mode === 'watch') return watchBack(session, lesson)
  if (session.mode === 'follow' || lesson.coach) return followBack(session, lesson)
  return session
}

export function canStepBack(session: LearnSession, lesson: Lesson): boolean {
  if (session.mode === 'watch') return session.cursor > 0
  if (session.mode !== 'follow' && !lesson.coach) return false
  const scene = lesson.scenes[session.sceneIndex]
  return !!scene && lastPracticeMove(scene, session) !== null
}

export function hasContinuation(session: LearnSession, lesson: Lesson): boolean {
  const scene = lesson.scenes[session.sceneIndex]
  if (!scene) return false
  if (session.mode === 'watch') return session.cursor < canonicalMoves(scene).length
  if (session.phase === 'white' || session.phase === 'demo') return true
  if (session.phase !== 'correct') return false
  if (session.stepIndex + 1 < scene.steps.length) return true
  return session.mode === 'practice' && session.sceneIndex + 1 < lesson.scenes.length
}

export function isFinished(session: LearnSession, lesson: Lesson): boolean {
  const scene = lesson.scenes[session.sceneIndex]
  if (!scene) return false
  if (session.mode === 'watch') return canonicalMoves(scene).length > 0 && session.cursor >= canonicalMoves(scene).length
  if (session.phase === 'done') return true
  if (session.phase !== 'correct') return false
  if (session.mode === 'practice' && session.sceneIndex < lesson.scenes.length - 1) return false
  return session.stepIndex === scene.steps.length - 1
}

export function currentStudentHint(session: LearnSession, lesson: Lesson): string | null {
  return currentChoice(session, lesson)?.hint ?? null
}

export function currentScriptedPlay(session: LearnSession, lesson: Lesson): { point: Point; why: string; watch: string } | null {
  const scene = lesson.scenes[session.sceneIndex]
  const step = scene?.steps[session.stepIndex]
  if (!scene || !step) return null
  const setup = setupLength(scene)
  const point = step.kind === 'white'
    ? whitePoint(step, lastAfterSetup(session.state, 'black', setup))
    : choiceFor(step, lastAfterSetup(session.state, 'white', setup)).line
  return { point, why: step.why, watch: step.watch }
}
