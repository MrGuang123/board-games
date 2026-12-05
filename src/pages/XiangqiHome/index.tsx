import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { GameEntryHeader, GameEntryHeading } from '@/components/GameEntryHeader'
import { MatchEntryActions } from '@/components/MatchSetup/MatchEntryActions'
import { XiangqiNewMatch } from '@/components/MatchSetup/XiangqiNewMatch'
import { XiangqiTools } from '@/components/XiangqiTools'
import { XIANGQI_LESSONS } from '@/content/xiangqi/lessons'
import { useXiangqi } from '@/stores/xiangqi'
import { useXiangqiLearn } from '@/stores/xiangqiLearn'
import { useXiangqiSettings } from '@/stores/xiangqiSettings'
import { unlockAudio } from '@/utils/sound'
import { initialPlacements } from '@/xiangqi/board'

const PIECE_SIZE = 52

function asset(path: string) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}game-assets/xiangqi/${path}`
}

export function XiangqiHome() {
  const navigate = useNavigate()
  const game = useXiangqi((state) => state.game)
  const lastFinished = useXiangqi((state) => state.lastFinished)
  const issue = useXiangqi((state) => state.issue)
  const cursor = useXiangqiLearn((state) => state.cursor)
  const cursorIssue = useXiangqiLearn((state) => state.cursorIssue)
  const [tool, setTool] = useState<'rules' | 'settings' | null>(null)
  const [newMatch, setNewMatch] = useState(false)
  const inProgress = game?.status === 'playing' && game.moves.length > 0
  const learnTo = cursor ? `/xiangqi/learn/${cursor.lessonId}` : `/xiangqi/learn/${XIANGQI_LESSONS[0].id}`

  return (
    <main className="game-entry game-entry--xiangqi">
      <div className="game-entry__inner">
        <GameEntryHeader>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('rules')}>玩法说明</button>
          <button type="button" className={buttonClass('ghost')} onClick={() => setTool('settings')}>设置</button>
        </GameEntryHeader>
        <div className="game-entry__hero">
          <section className="game-entry__copy">
            <GameEntryHeading title="中国象棋" />
            <p className="game-entry__description">红方先走。先把对方将死或困住的一方获胜。</p>
            {issue === 'invalid' ? <p className="mt-4 text-accent">象棋的对局存档读不了。其他棋和学习进度还在，另开一局会换掉这份坏存档。</p> : null}
            {cursorIssue ? <p className="mt-2 text-accent">有一课的进度读不了，会从那一课的开头再学。已经看过和做过的还在。</p> : null}
            <MatchEntryActions
              inProgress={inProgress}
              playTo="/xiangqi/play"
              learnTo={learnTo}
              learnLabel={cursor ? '继续学棋' : '学一手'}
              onNewMatch={() => setNewMatch(true)}
              onResume={() => { if (useXiangqiSettings.getState().sound) unlockAudio() }}
            />
            <div className="game-entry__links">
              <Link to="/xiangqi/learn" className={buttonClass('ghost')}>课程</Link>
              {lastFinished ? <Link to="/xiangqi/review" className={buttonClass('ghost')}>回看最近一局</Link> : null}
            </div>
          </section>
          <div className="game-entry__art">
            <svg className="block h-auto w-full max-w-[26rem]" viewBox="0 0 560 624" role="img" aria-label="中国象棋的标准开局。黑方在上，红方在下，各有十六枚棋子。">
              <image href={asset('board.svg')} width="560" height="624" />
              {initialPlacements().map((item) => (
                <image
                  key={`${item.file}:${item.rank}`}
                  href={asset(`pieces/${item.side}-${item.kind}.svg`)}
                  x={56 + 56 * item.file - PIECE_SIZE / 2}
                  y={60 + 56 * item.rank - PIECE_SIZE / 2}
                  width={PIECE_SIZE}
                  height={PIECE_SIZE}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
      <XiangqiTools open={tool} onClose={() => setTool(null)} />
      {newMatch ? <XiangqiNewMatch inProgress={inProgress} onClose={() => setNewMatch(false)} onStart={() => navigate('/xiangqi/play')} /> : null}
    </main>
  )
}
