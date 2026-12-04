import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hole, holesIn } from '@/checkers/board'
import { playCount } from '@/checkers/rules'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { CheckersTools } from '@/components/CheckersTools'
import { GameEntryHeader, GameEntryHeading } from '@/components/GameEntryHeader'
import { Modal } from '@/components/Modal'
import { CHECKERS_LESSONS } from '@/content/checkers/lessons'
import { useCheckers } from '@/stores/checkers'
import { useCheckersLearn } from '@/stores/checkersLearn'

const ART = `${import.meta.env.BASE_URL}game-assets/chinese-checkers/`
const OPENING_PIECES = [
  ...holesIn('north').map((point) => ({ ...point, side: 'jade' })),
  ...holesIn('south').map((point) => ({ ...point, side: 'coral' })),
]
const JUMP_START = hole('q-3r6')
const JUMP_END = hole('q-3r4')
const JUMP_ARC = `M${JUMP_START.x} ${JUMP_START.y} Q${JUMP_START.x + 28} ${JUMP_END.y + 24} ${JUMP_END.x} ${JUMP_END.y}`

export function CheckersHome() {
  const navigate = useNavigate()
  const game = useCheckers((state) => state.game)
  const issue = useCheckers((state) => state.issue)
  const lastFinished = useCheckers((state) => state.lastFinished)
  const cursor = useCheckersLearn((state) => state.cursor)
  const cursorIssue = useCheckersLearn((state) => state.cursorIssue)
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [confirm, setConfirm] = useState(false)
  const inProgress = Boolean(game && game.status === 'playing' && playCount(game.events) > 0)
  const learnTo = cursor ? `/checkers/learn/${cursor.lessonId}` : `/checkers/learn/${CHECKERS_LESSONS[0].id}`
  const learnLabel = cursor ? '继续学棋' : '学一手'

  const startFresh = () => {
    useCheckers.getState().startNew()
    navigate('/checkers/play')
  }
  const openPlay = () => {
    if (!game) useCheckers.getState().startNew()
    navigate('/checkers/play')
  }

  return (
    <main className="game-entry game-entry--checkers">
      <div className="game-entry__inner">
        <GameEntryHeader>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('rules')}>玩法说明</button>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('settings')}>设置</button>
        </GameEntryHeader>
        <div className="game-entry__hero">
          <div className="game-entry__copy">
            <GameEntryHeading title="跳棋" />
            <p className="game-entry__description">跳过一颗棋，把自己的 10 颗棋送到对面。</p>
            {issue === 'invalid' ? <p className="mt-4 text-accent">跳棋的对局存档读不了。其他棋和学习进度还在，另开一局会换掉这份坏存档。</p> : null}
            {cursorIssue ? <p className="mt-2 text-accent">有一课的进度读不了，会从那一课的开头再学。已经完成的课还在。</p> : null}
            <div className="game-entry__actions">
              {inProgress ? (
                <Link to="/checkers/play" className={buttonClass('primary')}>继续对局</Link>
              ) : (
                <Link to={learnTo} className={buttonClass('primary')}>{learnLabel}</Link>
              )}
              {inProgress ? (
                <Link to={learnTo} className={buttonClass('secondary')}>{learnLabel}</Link>
              ) : (
                <Button onClick={openPlay}>开始对局</Button>
              )}
            </div>
            <div className="game-entry__links">
              <Link to="/checkers/learn" className={buttonClass('ghost')}>课程</Link>
              <Link to="/checkers/learn#records" className={buttonClass('ghost')}>棋谱</Link>
              {inProgress ? (
                <button type="button" className={buttonClass('ghost')} onClick={() => setConfirm(true)}>另开一局</button>
              ) : null}
              {lastFinished ? <Link to="/checkers/review" className={buttonClass('ghost')}>回看最近一局</Link> : null}
            </div>
          </div>
          <div className="game-entry__art">
            <OpeningPreview />
          </div>
        </div>
      </div>
      <CheckersTools open={tool} onClose={() => setTool(null)} />
      <Modal open={confirm} title="另开一局？" onClose={() => setConfirm(false)}>
        <p className="text-sm leading-6">当前这局还没下完。另开一局会换掉它。</p>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={startFresh}>另开一局</Button>
          <Button onClick={() => setConfirm(false)}>留下这局</Button>
        </div>
      </Modal>
    </main>
  )
}

function OpeningPreview() {
  return (
    <svg viewBox="0 0 640 640" role="img" aria-label="六角星跳棋开局。弧线示意珊瑚棋跳过一颗相邻棋子，落在亮圈。">
      <image href={`${ART}board.svg`} width="640" height="640" />
      <path d={JUMP_ARC} fill="none" stroke="#533524" strokeWidth="9" strokeLinecap="round" />
      <path d={JUMP_ARC} fill="none" stroke="#fff3c6" strokeWidth="4" strokeLinecap="round" />
      <circle cx={JUMP_END.x} cy={JUMP_END.y} r="17" fill="none" stroke="#533524" strokeWidth="8" />
      <circle cx={JUMP_END.x} cy={JUMP_END.y} r="17" fill="none" stroke="#fff3c6" strokeWidth="4" />
      {OPENING_PIECES.map(({ id, x, y, side }) => (
        <image key={id} href={`${ART}piece-${side}.svg`} x={x - 16.5} y={y - 16.5} width="33" height="33" />
      ))}
    </svg>
  )
}
