import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Button } from '@/components/Button'
import { RhymeCue } from '@/components/Rhyme'
import { buttonClass } from '@/components/Button/styles'
import { CheckersBoard, type BoardMark } from '@/components/CheckersBoard'
import { Panel } from '@/components/Panel'
import { createPosition, undoToPreviousPlay } from '@/checkers/rules'
import { choices, emptySelection, previewMove, pressHole, retreatHop, type Selection } from '@/checkers/selection'
import { playCheckers } from '@/checkers/sound'
import type { LessonCursor } from '@/checkers/learnStorage'
import { lessonSceneCleared, restorePieces, tryLesson } from '@/checkers/study'
import { holeLabel, passText } from '@/checkers/text'
import { CHECKERS_LESSONS } from '@/content/checkers/lessons'
import { checkersRhymeLine } from '@/content/rhymes'
import { useCheckersLearn } from '@/stores/checkersLearn'
import { useCheckersReducedMotion, useCheckersSettings } from '@/stores/checkersSettings'
import { needsConfirm } from '@/utils/confirm'
import { joinSentences } from '@/utils/format'
import '../desk.css'

export function CheckersLesson() {
  const { id = '' } = useParams()
  const lesson = CHECKERS_LESSONS.find((item) => item.id === id)
  const saved = useCheckersLearn((state) => state.cursor)
  const [session, setSession] = useState<LessonCursor>(() => (
    saved?.lessonId === id ? saved : { lessonId: id, sceneIndex: 0, events: [], hintLevel: 0 }
  ))
  const [selection, setSelection] = useState<Selection>(emptySelection)
  const [focusId, setFocusId] = useState('q0r0')
  const [cleared, setCleared] = useState(() => sceneCleared(id, saved))
  const [note, setNote] = useState<string | null>(null)
  const [finishedLesson, setFinishedLesson] = useState(false)
  const [boundId, setBoundId] = useState(id)
  const reduced = useCheckersReducedMotion()
  const confirmMode = useCheckersSettings((state) => state.confirm)
  if (boundId !== id) {
    const current = useCheckersLearn.getState().cursor
    setBoundId(id)
    setSession(current?.lessonId === id ? current : { lessonId: id, sceneIndex: 0, events: [], hintLevel: 0 })
    setFinishedLesson(false)
    setCleared(sceneCleared(id, current))
    setSelection(emptySelection)
    setNote(null)
  }

  useEffect(() => { document.title = lesson ? lesson.title : '学跳棋' }, [lesson])

  if (!lesson) return <Navigate to="/checkers/learn" replace />
  const scene = lesson.scenes[session.sceneIndex] ?? lesson.scenes[0]
  const state = scene.role === 'play'
    ? restorePieces(scene.pieces, scene.turn, scene.turn, session.events)
    : createPosition(scene.pieces, scene.turn)
  if (!state) return <Navigate to="/checkers/learn" replace />

  const save = (next: LessonCursor) => {
    setSession(next)
    useCheckersLearn.getState().saveCursor(next)
  }
  const optionList = scene.role === 'play' && !cleared ? choices(state, selection) : []
  const ready = scene.role === 'play' && !cleared ? previewMove(state, selection) : null
  const marks: Array<{ id: string, mark: BoardMark }> = [{ id: focusId, mark: 'focus' }]
  if (scene.role === 'watch') {
    const demoEnd = scene.demo.kind === 'step' ? scene.demo.to : scene.demo.path.at(-1)
    marks.push({ id: scene.demo.from, mark: 'selected' }, { id: demoEnd ?? scene.demo.from, mark: 'hint' })
  }
  if (selection.from) marks.push({ id: selection.from, mark: 'selected' })
  for (const option of optionList) marks.push({ id: option.to, mark: option.kind === 'jump' ? 'jump' : 'move' })
  if (scene.role === 'play' && scene.hint && session.hintLevel >= 1) marks.push({ id: scene.hint.piece, mark: 'hint' })
  if (scene.role === 'play' && scene.hint && session.hintLevel >= 2) marks.push({ id: scene.hint.target, mark: 'preview' })
  const previewEnd = selection.path.at(-1)
  if (previewEnd) marks.push({ id: previewEnd, mark: 'preview' })
  const route = scene.role === 'watch'
    ? [scene.demo.from, ...(scene.demo.kind === 'jump' ? scene.demo.path : [scene.demo.to])]
    : selection.from ? [selection.from, ...selection.path] : []

  const finishMove = (move: NonNullable<typeof ready>) => {
    if (scene.role !== 'play') return
    const result = tryLesson(scene, session.events, move)
    if (!result.ok) {
      setNote(result.message)
      playCheckers('illegal')
      return
    }
    const next = { ...session, events: result.events }
    save(next)
    setSelection(emptySelection)
    setCleared(result.done)
    setNote(result.done ? null : '对了，按这个目标继续。')
    playCheckers('place', scene.turn)
  }

  const activate = (holeId: string, pointerType: string) => {
    if (scene.role !== 'play' || cleared) return
    const result = pressHole(state, selection, holeId, needsConfirm(confirmMode, pointerType))
    if (result.selection.message === '这是对方的棋子。' || result.selection.message === '这一步不能走到这里。' || result.selection.message === '先选自己的一颗棋子。') {
      playCheckers('illegal')
    }
    setSelection(result.selection)
    if (result.move) finishMove(result.move)
  }

  const finish = () => {
    if (ready) finishMove(ready)
  }

  const continueScene = () => {
    const sceneIndex = session.sceneIndex + 1
    if (sceneIndex >= lesson.scenes.length) {
      useCheckersLearn.getState().completeLesson(lesson.id)
      setFinishedLesson(true)
      return
    }
    save({ lessonId: lesson.id, sceneIndex, events: [], hintLevel: 0 })
    setSelection(emptySelection)
    setCleared(false)
    setNote(null)
  }

  const undo = () => {
    if (selection.path.length > 0) {
      setSelection(retreatHop(selection))
      return
    }
    if (selection.from) {
      setSelection(emptySelection)
      return
    }
    const base = createPosition(scene.pieces, scene.turn, { resolve: false })
    const nextEvents = undoToPreviousPlay(base, state).events
    save({ ...session, events: nextEvents })
    setCleared(false)
    setNote(null)
  }

  const nextLesson = CHECKERS_LESSONS[CHECKERS_LESSONS.findIndex((item) => item.id === lesson.id) + 1]
  const rhyme = checkersRhymeLine(lesson.id)

  return (
    <main className="desk game-entry--checkers">
      <div className="desk-board">
        <CheckersBoard
          occupants={state.occupants}
          turn={scene.turn}
          marks={marks}
          route={route}
          ghost={previewEnd ? { id: previewEnd, side: scene.turn } : null}
          focusId={focusId}
          onFocus={setFocusId}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={undo}
          labelFor={(holeId) => holeLabel(holeId, state.occupants[holeId] ?? null)}
          reducedMotion={reduced}
        />
      </div>
      <aside className="desk-panel">
        <p className="sr-only" aria-live="polite">{joinSentences([scene.prompt, note, selection.message])}</p>
        <Link to="/checkers/learn" className={buttonClass()}>返回课程</Link>
        <Panel className="space-y-2 p-3 text-sm leading-6">
          <p className="text-accent">{session.sceneIndex + 1} / {lesson.scenes.length}</p>
          <h1 className="font-serif text-2xl text-title">{lesson.title}</h1>
          {rhyme ? <RhymeCue line={rhyme} /> : null}
          {scene.role === 'watch' ? (
            <>
              <p>{scene.prompt}</p>
              <p>{scene.success}</p>
            </>
          ) : (
            <p>{cleared ? scene.success : scene.prompt}</p>
          )}
          {note ? <p className="text-accent">{note}</p> : null}
          {selection.message ? <p>{selection.message}</p> : null}
          {state.passed && scene.pieces.some((piece) => piece.side === state.passed) ? <p>{passText(state.passed)}</p> : null}
          {scene.role === 'play' && scene.hint && session.hintLevel >= 1 ? (
            <p>看{holeLabel(scene.hint.piece, scene.turn)}，{scene.hint.direction}。</p>
          ) : null}
        </Panel>
        <div className="desk-actions">
          {scene.role === 'watch' ? <Button variant="primary" onClick={continueScene}>我来走</Button> : null}
          {scene.role === 'play' && !cleared ? <Button variant="primary" disabled={!ready} onClick={finish}>完成这手</Button> : null}
          {cleared && !finishedLesson ? (
            <Button variant="primary" onClick={continueScene}>{session.sceneIndex + 1 >= lesson.scenes.length ? '完成这课' : '下一步'}</Button>
          ) : null}
          {scene.role === 'play' && !cleared ? <Button disabled={selection.path.length === 0} onClick={() => setSelection(retreatHop(selection))}>退回一跳</Button> : null}
          {scene.role === 'play' && !cleared && !finishedLesson ? <Button onClick={undo}>悔棋</Button> : null}
          {scene.role === 'play' && !cleared && !finishedLesson && scene.hint ? (
            <Button
              disabled={session.hintLevel >= 2}
              onClick={() => save({ ...session, hintLevel: session.hintLevel >= 2 ? 2 : (session.hintLevel + 1) as 0 | 1 | 2 })}
            >
              {session.hintLevel === 0 ? '提示' : '再给一点提示'}
            </Button>
          ) : null}
          {!cleared && !finishedLesson ? (
            <Button onClick={() => { save({ lessonId: lesson.id, sceneIndex: session.sceneIndex, events: [], hintLevel: 0 }); setCleared(false); setNote(null); setSelection(emptySelection) }}>
              重来
            </Button>
          ) : null}
        </div>
        {finishedLesson ? (
          <div className="desk-actions">
            {nextLesson ? <Link to={`/checkers/learn/${nextLesson.id}`} className={buttonClass('primary')}>下一课</Link> : null}
            <Link to="/checkers" className={buttonClass()}>去下正式一局</Link>
          </div>
        ) : null}
      </aside>
    </main>
  )
}

function sceneCleared(lessonId: string, cursor: LessonCursor | null): boolean {
  if (!cursor || cursor.lessonId !== lessonId) return false
  const lesson = CHECKERS_LESSONS.find((item) => item.id === lessonId)
  const scene = lesson?.scenes[cursor.sceneIndex]
  return scene ? lessonSceneCleared(scene, cursor.events) : false
}
