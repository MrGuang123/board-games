import { Link } from 'react-router-dom'
import { BoardSurface } from '@/components/BoardSurface'
import { buttonClass } from '@/components/Button/styles'
import { Coach } from '@/components/Coach'
import { MatchStorageNotice } from '@/components/MatchStorageNotice'
import { learningLink } from '@/content/learn'
import { useApp } from '@/stores/app'
import { useGame } from '@/stores/game'
import { useLearn } from '@/stores/learn'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import './home.css'

export function Home() {
  const title = useApp((state) => state.title)
  const inProgress = useGame((state) => state.hasActiveMatch && state.status === 'playing')
  const hasReview = useGame((state) => state.lastFinished !== null)
  const progress = useLearn((state) => state.progress)
  const simple = useSettings((state) => state.presentation === 'simple')
  const learning = learningLink(progress)
  const newMatch = () => useUi.getState().openDialog('newGame')

  return (
    <main className="home-scene h-svh overflow-y-auto">
      <div className="home-wrap">
        <header className="flex min-h-14 items-center justify-end">
          <button type="button" className={buttonClass('ghost')} onClick={() => useUi.getState().openDialog('settings')}>
            设置
          </button>
        </header>
        <div className="home-layout">
          <section className="home-copy">
            <h1 className="enter-rise font-serif text-title">{title}</h1>
            <p className="mt-3 text-base leading-relaxed text-body sm:text-lg">黑棋先下，先把五颗同色棋子连成一线。</p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Link to={learning.to} className={buttonClass('primary')}>
                {learning.label}
              </Link>
              {inProgress ? (
                <>
                  <Link to="/play" className={buttonClass('secondary')}>继续对局</Link>
                  <button type="button" className={buttonClass('ghost')} onClick={newMatch}>新对局</button>
                </>
              ) : (
                <button type="button" className={buttonClass('secondary')} onClick={newMatch}>开始对局</button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-1">
              <Link to="/learn" className={buttonClass('ghost')}>课程与棋谱</Link>
              {hasReview ? <Link to="/review" className={buttonClass('ghost')}>回看最近一局</Link> : null}
              <button type="button" className={buttonClass('ghost')} onClick={() => useUi.getState().openDialog('rules')}>
                玩法说明
              </button>
            </div>
            <MatchStorageNotice className="mt-4" />
            {simple ? null : (
              <div className="home-partners" aria-hidden="true">
                <Coach event="welcome" />
                <Coach event="welcome" speaker="white" />
              </div>
            )}
          </section>
          <div className="home-board" aria-hidden="true">
            <BoardSurface mode="showcase" />
          </div>
        </div>
      </div>
    </main>
  )
}
