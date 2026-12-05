import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { hole, holesIn } from '@/checkers/board'
import { playCount } from '@/checkers/rules'
import { buttonClass } from '@/components/Button/styles'
import { CheckersTools } from '@/components/CheckersTools'
import { GameEntryHeader, GameEntryHeading } from '@/components/GameEntryHeader'
import { CheckersNewMatch } from '@/components/MatchSetup/CheckersNewMatch'
import { MatchEntryActions } from '@/components/MatchSetup/MatchEntryActions'
import { CHECKERS_LESSONS } from '@/content/checkers/lessons'
import { useCheckers } from '@/stores/checkers'
import { useCheckersLearn } from '@/stores/checkersLearn'
import { useCheckersSettings } from '@/stores/checkersSettings'
import { unlockAudio } from '@/utils/sound'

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
  const [newMatch, setNewMatch] = useState(false)
  const inProgress = Boolean(game && game.status === 'playing' && playCount(game.events) > 0)
  const learnTo = cursor ? `/checkers/learn/${cursor.lessonId}` : `/checkers/learn/${CHECKERS_LESSONS[0].id}`
  const learnLabel = cursor ? '继续学棋' : '学一手'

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
            <MatchEntryActions
              inProgress={inProgress}
              playTo="/checkers/play"
              learnTo={learnTo}
              learnLabel={learnLabel}
              onNewMatch={() => setNewMatch(true)}
              onResume={() => { if (useCheckersSettings.getState().sound) unlockAudio() }}
            />
            <div className="game-entry__links">
              <Link to="/checkers/learn" className={buttonClass('ghost')}>课程</Link>
              <Link to="/checkers/learn#records" className={buttonClass('ghost')}>棋谱</Link>
              {lastFinished ? <Link to="/checkers/review" className={buttonClass('ghost')}>回看最近一局</Link> : null}
            </div>
          </div>
          <div className="game-entry__art">
            <OpeningPreview />
          </div>
        </div>
      </div>
      <CheckersTools open={tool} onClose={() => setTool(null)} />
      {newMatch ? <CheckersNewMatch inProgress={inProgress} onClose={() => setNewMatch(false)} onStart={() => navigate('/checkers/play')} /> : null}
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
