import { FILLER_NOTE, usesFillerCorners } from '@/content/learn'
import { gomokuRhymeLine } from '@/content/rhymes'
import { formatPoint } from '@/game/notation'
import type { Player, Point } from '@/game/types'
import type { Lesson } from '@/learn/types'
import {
  activeHintPoints,
  canonicalMoves,
  canStepBack,
  currentStudentHint,
  hasContinuation,
  isFinished,
  type LearnSession,
} from '@/learn/session'

export type LearnView = {
  title: string
  kicker: string
  liveTitle: string
  detail: string | null
  note: string | null
  hint: string | null
  hintLabel: string | null
  finished: boolean
  success: boolean
  welcome: boolean
  speaker: Player
  action: string | null
  showBack: boolean
  canBack: boolean
  inputEnabled: boolean
  hintPoints: Point[]
  rhyme: string | null
}

export function describeSession(session: LearnSession, lesson: Lesson): LearnView {
  const scene = lesson.scenes[session.sceneIndex]!
  const finished = isFinished(session, lesson)
  const base = {
    title: session.title,
    note: usesFillerCorners(scene.setup) ? FILLER_NOTE : null,
    finished,
    canBack: canStepBack(session, lesson),
    showBack: session.mode !== 'practice' || !!lesson.coach,
    welcome: session.lessonId === 'first-move' && session.sceneIndex === 0 && session.phase === 'student',
    speaker: session.state.currentPlayer,
  }
  if (session.mode === 'watch') {
    const plays = canonicalMoves(scene)
    const last = plays[session.cursor - 1]
    const outcome = session.state.status === 'draw' ? '这局和棋。'
      : session.state.winner === 'black' ? '黑棋赢了。'
        : session.state.winner === 'white' ? '白棋赢了。' : '这一段看完了。'
    return {
      ...base,
      speaker: last?.player ?? base.speaker,
      kicker: `第 ${session.cursor} / ${plays.length} 手`,
      liveTitle: finished ? outcome
        : last ? `${last.player === 'black' ? '黑棋' : '白棋'}下在 ${formatPoint(last.point)}。` : '看看第一手怎么走。',
      detail: last ? scene.steps[last.stepIndex]?.why || null : null,
      success: false,
      action: finished ? null : '下一手',
      hint: null,
      hintLabel: null,
      inputEnabled: false,
      hintPoints: [],
      rhyme: gomokuRhymeLine(lesson.id, scene.id),
    }
  }

  const step = scene.steps[session.stepIndex]
  const previous = scene.steps[session.stepIndex - 1]
  const student = step?.kind === 'student' ? step : null
  const correct = session.phase === 'correct'
  const success = correct || (finished && session.mode === 'practice')
  const scripted = session.phase === 'white' || session.phase === 'demo'
  const writable = session.phase === 'student'
  const hint = writable && session.mistakes > 0 ? currentStudentHint(session, lesson) : null
  const doneTitle = session.mode === 'practice'
    ? (lesson.coach ? '陪练目标达成！' : '这一课完成了！')
    : session.state.winner === 'white' ? '跟完了，白棋获胜。' : '这一谱跟完了！'

  return {
    ...base,
    speaker: success ? 'black' : base.speaker,
    kicker: session.mode === 'follow' ? `第 ${session.stepIndex + 1} / ${scene.steps.length} 手`
      : lesson.scenes.length > 1 ? `第 ${session.sceneIndex + 1} / ${lesson.scenes.length} 题` : scene.title,
    liveTitle: finished ? doneTitle
      : correct ? '走对了！'
        : scripted ? (session.phase === 'white' ? '轮到白棋。' : '看看黑棋这一步。')
          : student?.doing || '轮到你下黑棋。',
    detail: correct ? student?.after || null
      : finished ? step?.why || null : writable && previous?.kind === 'white' ? previous.why || null : null,
    success,
    action: hasContinuation(session, lesson)
      ? session.phase === 'white' ? '看白棋落子' : session.phase === 'demo' ? '看黑棋落子' : '下一步'
      : null,
    hint,
    hintLabel: writable && session.mistakes < 2 ? (session.mistakes === 0 ? '提示' : '再给一点提示') : null,
    inputEnabled: writable,
    hintPoints: activeHintPoints(session, lesson),
    rhyme: gomokuRhymeLine(lesson.id, scene.id),
  }
}
