import { applyMove, createPosition, replayFrom } from '@/xiangqi/rules'
import type { Move, Placement, Side, Square, XiangqiState } from '@/xiangqi/types'

export type SceneBase = {
  id: string
  prompt: string
  success: string
  pieces: Placement[]
  turn: Side
}

export type WatchScene = SceneBase & { role: 'watch', demo: Move }
export type PlayScene = SceneBase & {
  role: 'play'
  hint?: { square: Square, text: string, target?: Square }
  accept: (move: Move, before: XiangqiState, after: XiangqiState) => boolean
}
export type LessonScene = WatchScene | PlayScene

export type XiangqiLesson = {
  id: string
  title: string
  summary: string
  scenes: LessonScene[]
}

export function sceneKey(lessonId: string, sceneId: string): string {
  return `${lessonId}/${sceneId}`
}

export function restoreLesson(scene: SceneBase, moves: Move[]): XiangqiState | null {
  return replayFrom(createPosition(scene.pieces, scene.turn), moves)
}

export function tryLesson(scene: PlayScene, moves: Move[], move: Move) {
  const state = restoreLesson(scene, moves)
  if (!state || state.status !== 'playing') return { ok: false as const, message: '这课现在不能走。' }
  const applied = applyMove(state, move)
  if (!applied.ok) return { ok: false as const, message: applied.reason }
  if (!scene.accept(move, state, applied.state)) return { ok: false as const, message: '这一步可以走，但这课要练别的。' }
  return { ok: true as const, moves: [...moves, move], state: applied.state }
}

export function resumeIndex(lesson: XiangqiLesson, watched: string[], solved: string[]): number {
  const index = lesson.scenes.findIndex((scene) => {
    const key = sceneKey(lesson.id, scene.id)
    return scene.role === 'watch' ? !watched.includes(key) : !solved.includes(key)
  })
  return index < 0 ? 0 : index
}
