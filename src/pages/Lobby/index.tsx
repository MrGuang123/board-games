import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Coach } from '@/components/Coach'
import { GameEntryHeading } from '@/components/GameEntryHeader'
import { BackIcon } from '@/components/Icon'
import { learningLink } from '@/content/learn'
import { useGame } from '@/stores/game'
import { useLearn } from '@/stores/learn'
import { readOtherGames } from '@/pages/Lobby/progress'
import './lobby.css'

function asset(path: string) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}${path}`
}

export function Lobby() {
  const gomoku = useGame((state) => state.status === 'playing' && state.moves.length > 0)
  const gomokuLearning = learningLink(useLearn((state) => state.progress))
  const gomokuCompleted = useLearn((state) => state.progress.completedLessonIds.length)
  const saved = readOtherGames()
  const checkers = saved.checkers.playing
  const checkersLesson = saved.checkers.lessonId
  const checkersCompleted = saved.checkers.completed
  const xiangqi = saved.xiangqi.playing
  const xiangqiLesson = saved.xiangqi.lessonId
  const xiangqiCompleted = saved.xiangqi.completed

  return (
    <main className="lobby">
      <div className="lobby-wrap">
        <header className="lobby-intro">
          <div>
            <GameEntryHeading title="家庭棋桌" />
            <p>今天想下哪种棋？</p>
          </div>
          <Coach event="welcome" />
        </header>
        <div className="lobby-grid">
          <GameCard
            game="gomoku"
            title="五子棋"
            description="把五颗同色棋子连成一排。"
            action="去下五子棋"
            art={
              <div className="gomoku-miniature">
                <div className="gomoku-miniature__grid">
                  <div className="gomoku-miniature__line">
                    {[1, 2, 3, 4, 5].map((stone) => <i key={stone} />)}
                  </div>
                </div>
              </div>
            }
          >
            {gomoku ? <Link to="/play">继续对局</Link> : null}
            {gomokuLearning.label === '继续学棋' ? <Link to={gomokuLearning.to}>继续学棋</Link> : null}
            {gomokuLearning.label !== '继续学棋' && gomokuCompleted > 0 ? <span>已学 {gomokuCompleted} 课</span> : null}
          </GameCard>
          <GameCard
            game="checkers"
            title="跳棋"
            description="跳过棋子，去对面的营地。"
            action="去下跳棋"
            art={<img className="game-art__star" src={asset('game-assets/chinese-checkers/board.svg')} alt="" />}
          >
            {checkers ? <Link to="/checkers/play">继续对局</Link> : null}
            {checkersLesson ? <Link to={`/checkers/learn/${checkersLesson}`}>继续学棋</Link> : null}
            {checkersCompleted > 0 && !checkersLesson ? <span>已学 {checkersCompleted} 课</span> : null}
          </GameCard>
          <GameCard
            game="xiangqi"
            title="中国象棋"
            description="红先，把对方的将帅困住。"
            action="去下象棋"
            art={
              <>
                <img className="game-art__chess-board" src={asset('game-assets/xiangqi/board.svg')} alt="" />
                <div className="game-art__chess-pieces">
                  {['red-chariot', 'black-horse', 'red-cannon'].map((piece) => (
                    <img key={piece} src={asset(`game-assets/xiangqi/pieces/${piece}.svg`)} alt="" />
                  ))}
                </div>
              </>
            }
          >
            {xiangqi ? <Link to="/xiangqi/play">继续对局</Link> : null}
            {xiangqiLesson ? <Link to={`/xiangqi/learn/${xiangqiLesson}`}>继续学棋</Link> : null}
            {xiangqiCompleted > 0 && !xiangqiLesson ? <span>已学 {xiangqiCompleted} 课</span> : null}
          </GameCard>
        </div>
      </div>
    </main>
  )
}

function GameCard({ game, title, description, action, art, children }: {
  game: 'gomoku' | 'checkers' | 'xiangqi'
  title: string
  description: string
  action: string
  art: ReactNode
  children?: ReactNode
}) {
  return (
    <article className={`game-card game-card--${game}`}>
      <Link to={`/${game}`} className="game-card__entry">
        <div className="game-art" aria-hidden="true">{art}</div>
        <div className="game-copy">
          <h2>{title}</h2>
          <p>{description}</p>
          <span className="game-action">{action}<BackIcon size={17} /></span>
        </div>
      </Link>
      <div className="game-progress">{children}</div>
    </article>
  )
}
