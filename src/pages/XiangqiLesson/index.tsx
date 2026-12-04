import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Button } from '@/components/Button'
import { RhymeCue } from '@/components/Rhyme'
import { buttonClass } from '@/components/Button/styles'
import { Panel } from '@/components/Panel'
import { XiangqiBoard, type XiangqiMark } from '@/components/XiangqiBoard'
import { XIANGQI_LESSONS } from '@/content/xiangqi/lessons'
import { xiangqiRhymeLine } from '@/content/rhymes'
import { findGeneral, pieceAt } from '@/xiangqi/board'
import type { LessonCursor } from '@/xiangqi/learnStorage'
import { clickSquare, destinations, emptySelection, type Selection } from '@/xiangqi/selection'
import { playXiangqi } from '@/xiangqi/sound'
import { restoreLesson, sceneKey, tryLesson } from '@/xiangqi/study'
import { squareLabelAt, turnText } from '@/xiangqi/text'
import { needsConfirm, useXiangqiSettings } from '@/stores/xiangqiSettings'
import { useXiangqiLearn } from '@/stores/xiangqiLearn'
import type { Square } from '@/xiangqi/types'
import { joinSentences } from '@/utils/format'
import '../desk.css'

export function XiangqiLesson() {
  const { id = '' } = useParams()
  const lesson = XIANGQI_LESSONS.find((item) => item.id === id)
  const saved = useXiangqiLearn((state) => state.cursor)
  const confirmMode = useXiangqiSettings((state) => state.confirm)
  const [session, setSession] = useState<LessonCursor>(() => (
    saved?.lessonId === id ? saved : { lessonId: id, sceneIndex: 0, moves: [], hintLevel: 0 }
  ))
  const [selection, setSelection] = useState<Selection>(emptySelection)
  const [focus, setFocus] = useState<Square>({ file: 4, rank: 7 })
  const [cleared, setCleared] = useState(() => Boolean(saved?.lessonId === id && saved.moves.length > 0))
  const [note, setNote] = useState<string | null>(null)
  const [finishedLesson, setFinishedLesson] = useState(false)
  const [boundId, setBoundId] = useState(id)
  if (boundId !== id) {
    const current = useXiangqiLearn.getState().cursor
    setBoundId(id)
    const next: LessonCursor = current?.lessonId === id ? current : { lessonId: id, sceneIndex: 0, moves: [], hintLevel: 0 }
    setSession(next)
    setFinishedLesson(false)
    setCleared(next.moves.length > 0)
    setSelection(emptySelection)
    setNote(null)
  }

  useEffect(() => { document.title = lesson ? lesson.title : '学象棋' }, [lesson])
  if (!lesson) return <Navigate to="/xiangqi/learn" replace />
  const scene = lesson.scenes[session.sceneIndex] ?? lesson.scenes[0]
  const state = restoreLesson(scene, scene.role === 'play' ? session.moves : [])
  if (!state) return <Navigate to="/xiangqi/learn" replace />
  const facing = scene.id === 'face'

  const save = (next: LessonCursor) => {
    setSession(next)
    useXiangqiLearn.getState().saveCursor(next)
  }
  const options = scene.role === 'play' && !cleared ? destinations(state, selection.from) : []
  const marks: Array<{ square: Square, mark: XiangqiMark }> = [{ square: focus, mark: 'keyboard-focus' }]
  if (scene.role === 'watch') {
    marks.push({ square: scene.demo.from, mark: 'selected' }, { square: scene.demo.to, mark: 'preview' })
  }
  if (selection.from) marks.push({ square: selection.from, mark: 'selected' })
  if (selection.preview) marks.push({ square: selection.preview, mark: 'preview' })
  for (const option of options) marks.push({ square: option.square, mark: option.capture ? 'legal-capture' : 'legal-move' })
  if (scene.role === 'play' && scene.hint && session.hintLevel >= 1) marks.push({ square: scene.hint.square, mark: 'teaching-obstacle' })
  if (scene.role === 'play' && scene.hint?.target && session.hintLevel >= 2) marks.push({ square: scene.hint.target, mark: 'preview' })
  if (state.inCheck && !facing) {
    const general = findGeneral(state.board, state.turn)
    if (general) marks.push({ square: general, mark: 'in-check' })
  }
  const ghostPiece = selection.preview && selection.from ? pieceAt(state.board, selection.from) : null

  const activate = (square: Square, pointerType: string) => {
    if (scene.role !== 'play' || cleared) return
    const result = clickSquare(state, selection, square, needsConfirm(confirmMode, pointerType))
    setNote(null)
    if (result.selection.message) playXiangqi('illegal', scene.turn)
    setSelection(result.selection)
    if (!result.move) return
    const tried = tryLesson(scene, session.moves, result.move)
    if (!tried.ok) {
      setNote(tried.message)
      setSelection(emptySelection)
      playXiangqi('illegal', scene.turn)
      return
    }
    const next = { ...session, moves: tried.moves }
    save(next)
    setSelection(emptySelection)
    setCleared(true)
    setNote(null)
    useXiangqiLearn.getState().markSolved(sceneKey(lesson.id, scene.id))
    playXiangqi('place', scene.turn)
  }

  const continueScene = () => {
    if (scene.role === 'watch') useXiangqiLearn.getState().markWatched(sceneKey(lesson.id, scene.id))
    const sceneIndex = session.sceneIndex + 1
    if (sceneIndex >= lesson.scenes.length) {
      useXiangqiLearn.getState().completeLesson(lesson.id)
      setFinishedLesson(true)
      return
    }
    save({ lessonId: lesson.id, sceneIndex, moves: [], hintLevel: 0 })
    setSelection(emptySelection)
    setCleared(false)
    setNote(null)
  }

  const nextLesson = XIANGQI_LESSONS[XIANGQI_LESSONS.findIndex((item) => item.id === lesson.id) + 1]
  const rhyme = xiangqiRhymeLine(scene.id)

  return (
    <main className="desk game-entry--xiangqi">
      <div className="desk-board">
        <XiangqiBoard
          board={state.board}
          flipped={false}
          marks={marks}
          focus={focus}
          ghost={ghostPiece && selection.preview ? { square: selection.preview, piece: ghostPiece } : null}
          labelFor={(square) => squareLabelAt(state, square, false)}
          onFocus={setFocus}
          onActivate={activate}
          onCancel={() => setSelection(emptySelection)}
          onUndo={() => setSelection(emptySelection)}
        />
      </div>
      <aside className="desk-panel">
        <p className="sr-only" aria-live="polite">{joinSentences([scene.prompt, note, selection.message])}</p>
        <Link to="/xiangqi/learn" className={buttonClass()}>返回课程</Link>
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
            <p>{cleared || finishedLesson ? scene.success : scene.prompt}</p>
          )}
          <p>{turnText(state, { mentionCheck: !facing })}</p>
          {note ? <p className="text-accent">{note}</p> : null}
          {selection.message ? <p>{selection.message}</p> : null}
          {scene.role === 'play' && scene.hint && session.hintLevel >= 1 ? <p>{scene.hint.text}</p> : null}
        </Panel>
        <div className="desk-actions">
          {finishedLesson ? (
            nextLesson ? <Link to={`/xiangqi/learn/${nextLesson.id}`} className={buttonClass('primary')}>下一课</Link> : <Link to="/xiangqi" className={buttonClass('primary')}>去下棋</Link>
          ) : scene.role === 'watch' || cleared ? (
            <Button variant="primary" onClick={continueScene}>{scene.role === 'watch' ? '我来走' : '下一步'}</Button>
          ) : (
            <Button variant="primary" disabled={!selection.preview} onClick={() => selection.preview && activate(selection.preview, 'keyboard')}>确认走子</Button>
          )}
          {scene.role === 'play' && !cleared && !finishedLesson ? (
            <>
              <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
              <Button disabled={session.hintLevel >= 2} onClick={() => save({ ...session, hintLevel: session.hintLevel >= 1 ? 2 : 1 })}>
                {session.hintLevel === 0 ? '提示' : '再给一点提示'}
              </Button>
            </>
          ) : null}
        </div>
      </aside>
    </main>
  )
}
