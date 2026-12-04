import { Link } from 'react-router-dom'
import { BoardSurface } from '@/components/BoardSurface'
import { buttonClass } from '@/components/Button/styles'
import { Coach } from '@/components/Coach'
import { GameEntryHeader, GameEntryHeading } from '@/components/GameEntryHeader'
import { MatchStorageNotice } from '@/components/MatchStorageNotice'
import { learningLink } from '@/content/learn'
import { useApp } from '@/stores/app'
import { useGame } from '@/stores/game'
import { useLearn } from '@/stores/learn'
import { useUi } from '@/stores/ui'
import './home.css'

export function Home() {
  const title = useApp((state) => state.title)
  const inProgress = useGame((state) => state.status === 'playing' && state.moves.length > 0)
  const hasReview = useGame((state) => state.lastFinished !== null)
  const progress = useLearn((state) => state.progress)
  const learning = learningLink(progress)
  const firstLesson = learning.label === '开始学棋'
  const newMatch = () => useUi.getState().openDialog('newGame')

  return (
    <main className="home-scene h-svh overflow-y-auto">
      <div className="game-entry__inner">
        <GameEntryHeader>
          <button type="button" className={buttonClass('ghost')} onClick={() => useUi.getState().openDialog('settings')}>
            设置
          </button>
        </GameEntryHeader>
        <div className="home-layout">
          <section className="home-copy">
            <GameEntryHeading title={title} />
            <p className="game-entry__description">把五颗同色棋子连成一线，就赢了。</p>
            <div className="game-entry__actions home-actions">
              {inProgress ? <Link to="/play" className={buttonClass('primary')}>继续对局</Link> : null}
              <Link to={learning.to} className={buttonClass(inProgress ? 'secondary' : 'primary')}>
                {firstLesson ? '学一手' : learning.label}
              </Link>
              <button type="button" className={buttonClass(inProgress ? 'ghost' : 'secondary')} onClick={newMatch}>
                {inProgress ? '新对局' : '开始对局'}
              </button>
            </div>
            <div className="game-entry__links">
              <Link to="/learn" className={buttonClass('ghost')}>课程与棋谱</Link>
              {hasReview ? <Link to="/review" className={buttonClass('ghost')}>回看最近一局</Link> : null}
              <button type="button" className={buttonClass('ghost')} onClick={() => useUi.getState().openDialog('rules')}>
                玩法说明
              </button>
            </div>
            <MatchStorageNotice className="mt-4" />
            {firstLesson && !inProgress ? (
              <div className="home-guide">
                <Coach event="welcome" compact text="在线的交叉处，放下第一颗棋。" />
              </div>
            ) : null}
          </section>
          <div className="home-board" role="img" aria-label="示例棋盘上有五颗黑棋连成一线">
            <BoardSurface mode="showcase" showLastMove={false} />
          </div>
        </div>
      </div>
    </main>
  )
}
