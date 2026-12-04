import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { Rhyme } from '@/components/Rhyme'
import { GOMOKU_RHYME } from '@/content/rhymes'
import { LeaveMatchUi } from '@/components/LearnDesk'
import { COACH_LESSONS, LESSONS, LEARN_STAGES, learningLink, orderedRecords } from '@/content/learn'
import type { Lesson } from '@/learn/types'
import { useGame } from '@/stores/game'
import { useLearn } from '@/stores/learn'

export function Learn() {
  const progress = useLearn((state) => state.progress)
  const inProgress = useGame((state) => state.status === 'playing' && state.moves.length > 0)
  const records = orderedRecords()
  const destination = learningLink(progress)

  const lessonItem = (lesson: Lesson) => {
    const to = `/learn/lesson/${lesson.id}`
    const status = progress.independentLessonIds.includes(lesson.id) ? '独立通过'
      : progress.completedLessonIds.includes(lesson.id) ? '已练完'
        : destination.to === to ? '接下来' : ''
    return <ListItem key={lesson.id} to={to} title={lesson.title} detail={lesson.summary} status={status} />
  }

  return (
    <main className="scene-bg h-svh overflow-x-hidden overflow-y-auto">
      <LeaveMatchUi />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <nav className="flex flex-wrap gap-2">
          <Link to="/gomoku" className={buttonClass('secondary')}>返回五子棋</Link>
          <Link to="/" className={buttonClass('secondary')}>全部棋种</Link>
          {inProgress ? <Link to="/play" className={buttonClass('secondary')}>返回对局</Link> : null}
        </nav>
        <header>
          <h1 className="font-serif text-4xl text-title">学棋</h1>
          <div className="mt-4">
            <Rhyme lines={GOMOKU_RHYME.lines} compact />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {destination.to !== '/learn' ? <Link to={destination.to} className={buttonClass('primary')}>{destination.label}</Link> : null}
            <Link to="/learn/guide" className={buttonClass('secondary')}>查看规则</Link>
            <a href="#practice-games" className={buttonClass('secondary')}>陪练</a>
            <a href="#records" className={buttonClass('secondary')}>棋谱</a>
          </div>
        </header>
        {LEARN_STAGES.map((stage) => (
          <section key={stage} className="space-y-2">
            <h2 className="font-serif text-2xl text-title">{stage}</h2>
            <ul className="space-y-2">{LESSONS.filter((lesson) => lesson.stage === stage).map(lessonItem)}</ul>
          </section>
        ))}
        <section id="practice-games" className="space-y-2">
          <h2 className="font-serif text-2xl text-title">短局陪练</h2>
          <ul className="space-y-2">{COACH_LESSONS.map(lessonItem)}</ul>
        </section>
        <section id="records" className="space-y-3">
          <h2 className="font-serif text-2xl text-title">棋谱</h2>
          {(['game', 'example'] as const).map((kind) => (
            <div key={kind}>
              <h3 className="mb-2 text-title">{kind === 'game' ? '完整教学局' : '局面例题'}</h3>
              <ul className="space-y-2">
                {records.filter((record) => record.kind === kind).map((record) => (
                  <ListItem
                    key={record.id} to={`/learn/record/${record.id}`} title={record.title} detail={record.summary}
                    status={[
                      progress.watchedRecordIds.includes(record.id) && '看过',
                      progress.followedRecordIds.includes(record.id) && '跟过',
                      progress.completedRecordIds.includes(record.id) && '历史完成',
                    ].filter(Boolean).join(' · ')}
                  />
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}

function ListItem({ to, title, detail, status }: { to: string; title: string; detail: string; status: string }) {
  return (
    <li>
      <Link to={to} className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-panel-line bg-white/5 px-4 py-3">
        <span>
          <span className="block text-title">{title}</span>
          <span className="mt-0.5 block text-sm text-muted">{detail}</span>
        </span>
        {status ? <span className="text-right text-sm text-accent">{status}</span> : null}
      </Link>
    </li>
  )
}
