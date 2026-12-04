import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { CheckersBoard, type BoardMark } from '@/components/CheckersBoard'
import { Panel } from '@/components/Panel'
import { playCount } from '@/checkers/rules'
import { emptySelection } from '@/checkers/selection'
import { playCheckers } from '@/checkers/sound'
import { tryFollow, viewRecord, type CheckersRecord as RecordScript } from '@/checkers/study'
import { holeLabel } from '@/checkers/text'
import type { CheckersEvent, Move } from '@/checkers/types'
import { checkersRecord } from '@/content/checkers/records'
import { emptyRecordProgress, useCheckersLearn } from '@/stores/checkersLearn'
import { useCheckersReducedMotion } from '@/stores/checkersSettings'
import '../desk.css'

const EMPTY_RECORD = emptyRecordProgress()

export function CheckersRecord() {
  const { id = '' } = useParams()
  const record = checkersRecord(id)
  const savedRecord = useCheckersLearn((state) => state.records[id])
  const saved = savedRecord ?? EMPTY_RECORD
  const [mode, setMode] = useState<'watch' | 'follow'>('watch')
  const [index, setIndex] = useState(saved.watch)
  const [hop, setHop] = useState<number | null>(null)
  const [selection, setSelection] = useState(emptySelection)
  const [focusId, setFocusId] = useState('q0r0')
  const [note, setNote] = useState<string | null>(null)
  const [boundId, setBoundId] = useState(id)
  const reduced = useCheckersReducedMotion()
  const events = record ? replayFollow(record, saved.follow) : []
  if (boundId !== id) {
    setBoundId(id)
    setIndex(saved.watch)
    setHop(null)
    setNote(null)
    setSelection(emptySelection)
  }

  useEffect(() => { document.title = record ? record.title : '跳棋棋谱' }, [record])

  if (!record) return <Navigate to="/checkers/learn" replace />

  const watched = viewRecord(record, index, hop)
  const followState = events.length
    ? viewRecord(record, playCount(events), null)
    : viewRecord(record, 0, null)
  const shown = mode === 'watch' ? watched : followState
  const nextScript = record.moves[playCount(events)]
  const guide = mode === 'follow' && nextScript ? nextScript.move : null
  const optionList = mode === 'follow' && shown.status !== 'won' && guide
    ? choicesFromGuide(guide, selection.path)
    : []
  const ready = mode === 'follow' && guide ? previewMoveFrom(guide, selection) : null
  const marks: Array<{ id: string, mark: BoardMark }> = [{ id: focusId, mark: 'focus' }]
  if (guide) {
    marks.push({ id: guide.from, mark: 'hint' })
    const nextHole = guide.kind === 'step' ? guide.to : guide.path[selection.path.length] ?? guide.path.at(-1)
    if (nextHole) marks.push({ id: nextHole, mark: guide.kind === 'jump' ? 'jump' : 'move' })
  }
  for (const option of optionList) marks.push({ id: option.to, mark: option.kind })
  if (selection.path.at(-1)) marks.push({ id: selection.path.at(-1)!, mark: 'preview' })
  const currentMove = index > 0 ? record.moves[index - 1] : null
  const hopMax = currentMove?.move.kind === 'jump' ? currentMove.move.path.length : 0

  const remember = (patch: Partial<typeof saved>) => {
    const progress = { ...saved, ...patch }
    if (progress.watch >= record.moves.length) progress.watched = true
    if (progress.follow >= record.moves.length) progress.followed = true
    useCheckersLearn.getState().saveRecord(record.id, progress)
  }

  const finish = () => {
    if (!guide) return
    const move = ready
    if (!move) {
      setNote('先按棋谱点到这一手的落点。')
      return
    }
    const result = tryFollow(record, events, move)
    if (!result.ok) {
      setNote(result.message)
      playCheckers('illegal')
      return
    }
    setSelection(emptySelection)
    setNote(result.done ? record.result : null)
    remember({ follow: playCount(result.events) })
    playCheckers('place')
  }

  return (
    <main className="desk game-entry--checkers">
      <div className="desk-board">
        <CheckersBoard
          occupants={shown.occupants}
          turn={shown.turn}
          marks={marks}
          route={mode === 'watch' ? shown.route : selection.from ? [selection.from, ...selection.path] : guide ? [guide.from, ...(guide.kind === 'jump' ? guide.path : [guide.to])] : []}
          ghost={selection.path.at(-1) && guide ? { id: selection.path.at(-1)!, side: shown.turn } : null}
          focusId={focusId}
          onFocus={setFocusId}
          onActivate={(holeId) => {
            if (mode !== 'follow' || !guide) return
            if (holeId === guide.from && selection.path.length === 0) {
              setSelection({ from: holeId, path: [], message: null })
              return
            }
            const nextHole = guide.kind === 'step' ? guide.to : guide.path[selection.path.length]
            if (selection.from && holeId === nextHole) {
              setSelection({ from: selection.from, path: [...selection.path, holeId], message: null })
              return
            }
            setNote('这盘棋谱的下一步不是这一步。')
            playCheckers('illegal')
          }}
          onCancel={() => setSelection(emptySelection)}
          labelFor={(holeId) => holeLabel(holeId, shown.occupants[holeId] ?? null)}
          reducedMotion={reduced}
        />
      </div>
      <aside className="desk-panel">
        <p className="sr-only" aria-live="polite">{mode === 'watch' ? shown.text : note ?? nextScript?.text ?? record.result}</p>
        <Link to="/checkers/learn#records" className={buttonClass()}>返回棋谱</Link>
        <div className="desk-actions">
          <Button variant={mode === 'watch' ? 'primary' : 'secondary'} onClick={() => setMode('watch')}>看谱</Button>
          <Button variant={mode === 'follow' ? 'primary' : 'secondary'} onClick={() => setMode('follow')}>跟谱</Button>
        </div>
        <Panel className="space-y-2 p-3 text-sm leading-6">
          <h1 className="font-serif text-2xl text-title">{record.title}</h1>
          <p>{mode === 'watch' ? shown.text : nextScript?.text ?? record.result}</p>
          {note ? <p className="text-accent">{note}</p> : null}
        </Panel>
        {mode === 'watch' ? (
          <div className="desk-actions">
            <Button disabled={index === 0} onClick={() => { setIndex(0); setHop(null); remember({ watch: 0 }) }}>开局</Button>
            <Button disabled={index === 0} onClick={() => { const next = Math.max(0, index - 1); setIndex(next); setHop(null); remember({ watch: next }) }}>上一步</Button>
            <Button disabled={index >= record.moves.length} onClick={() => { const next = Math.min(record.moves.length, index + 1); setIndex(next); setHop(null); remember({ watch: next }) }}>下一步</Button>
            <Button disabled={index >= record.moves.length} onClick={() => { setIndex(record.moves.length); setHop(null); remember({ watch: record.moves.length }) }}>终局</Button>
            <Button disabled={hopMax < 2 || hop === 0} onClick={() => setHop((hop ?? hopMax) - 1)}>上一跳</Button>
            <Button disabled={hopMax < 2 || hop === null} onClick={() => setHop(hop !== null && hop + 1 >= hopMax ? null : (hop ?? 0) + 1)}>下一跳</Button>
          </div>
        ) : (
          <div className="desk-actions">
            <Button variant="primary" disabled={!ready} onClick={finish}>完成这手</Button>
            <Button disabled={!selection.from} onClick={() => setSelection(emptySelection)}>取消</Button>
            <Button onClick={() => { setSelection(emptySelection); setNote(null); remember({ follow: 0, followed: false }) }}>从头跟</Button>
          </div>
        )}
      </aside>
    </main>
  )
}

function replayFollow(record: RecordScript, count: number): CheckersEvent[] {
  let replay: CheckersEvent[] = []
  for (const step of record.moves.slice(0, count)) {
    const result = tryFollow(record, replay, step.move)
    if (!result.ok) break
    replay = result.events
  }
  return replay
}

function choicesFromGuide(move: Move, path: string[]) {
  if (move.kind === 'step') return path.length === 0 ? [{ to: move.to, kind: 'move' as const }] : []
  const next = move.path[path.length]
  return next ? [{ to: next, kind: 'jump' as const }] : []
}

function previewMoveFrom(guide: Move, selection: { from: string | null, path: string[] }) {
  if (!selection.from || selection.from !== guide.from) return null
  if (guide.kind === 'step') return selection.path.length === 1 && selection.path[0] === guide.to ? guide : null
  if (selection.path.length !== guide.path.length) return null
  return selection.path.every((id, index) => id === guide.path[index]) ? guide : null
}
