import { formatPoint, parsePoint } from '@/game/notation'
import { goToScene, placeStudent, playedMoves, proceed, type LearnSession } from '@/learn/session'
import { LEARN_CONTENT_VERSION, type LearnCheckpoint, type Lesson } from '@/learn/types'

export function toCheckpoint(session: LearnSession, lesson: Lesson): LearnCheckpoint {
  return {
    contentVersion: LEARN_CONTENT_VERSION,
    sceneId: session.sceneId,
    stepIndex: session.stepIndex,
    phase: session.phase,
    cursor: session.cursor,
    moves: playedMoves(session, lesson).map(({ point }) => formatPoint(point)),
    independent: session.independent,
    usedHint: session.usedHint,
  }
}

export function restoreCheckpoint(start: LearnSession, lesson: Lesson, checkpoint?: LearnCheckpoint): LearnSession {
  if (!checkpoint) return start
  const sceneIndex = lesson.scenes.findIndex((scene) => scene.id === checkpoint.sceneId)
  if (sceneIndex === -1 || (start.mode !== 'practice' && start.sceneIndex !== sceneIndex)) return start
  const sceneStart = sceneIndex === start.sceneIndex ? start : goToScene(start, lesson, sceneIndex)
  if (checkpoint.contentVersion !== LEARN_CONTENT_VERSION) return sceneStart

  let current = sceneStart
  for (let index = 0; index <= 2 * checkpoint.moves.length + 1; index += 1) {
    const played = playedMoves(current, lesson)
    if (played.some(({ point }, moveIndex) => formatPoint(point) !== checkpoint.moves[moveIndex])) return sceneStart
    if (played.length === checkpoint.moves.length && current.stepIndex === checkpoint.stepIndex &&
        current.phase === checkpoint.phase && current.cursor === checkpoint.cursor) {
      return { ...current, independent: checkpoint.independent, usedHint: checkpoint.usedHint }
    }
    if (current.phase === 'student' && current.mode !== 'watch') {
      const notation = checkpoint.moves[played.length]
      const point = notation ? parsePoint(notation) : null
      if (!point) return sceneStart
      const result = placeStudent(current, lesson, point)
      if (result.kind !== 'correct') return sceneStart
      current = result.session
    } else {
      const next = proceed(current, lesson)
      if (next === current || next.sceneId !== sceneStart.sceneId) return sceneStart
      current = next
    }
  }
  return sceneStart
}
