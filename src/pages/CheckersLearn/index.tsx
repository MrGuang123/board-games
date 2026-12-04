import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { Rhyme } from '@/components/Rhyme'
import { CHECKERS_RHYME } from '@/content/rhymes'
import { CHECKERS_LESSONS } from '@/content/checkers/lessons'
import { CHECKERS_RECORDS } from '@/content/checkers/records'
import { useCheckersLearn } from '@/stores/checkersLearn'

export function CheckersLearn() {
  const completed = useCheckersLearn((state) => state.completedLessonIds)
  const cursor = useCheckersLearn((state) => state.cursor)
  const records = useCheckersLearn((state) => state.records)
  const { hash } = useLocation()
  const recordsHeading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = '学跳棋' }, [])
  useLayoutEffect(() => {
    if (hash !== '#records') return
    recordsHeading.current?.focus({ preventScroll: true })
    recordsHeading.current?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <main className="game-entry--checkers scene-bg h-svh overflow-auto px-4 py-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <Link to="/checkers" className={buttonClass()}>返回跳棋</Link>
        <header>
          <h1 className="font-serif text-4xl text-title">学跳棋</h1>
          <p className="mt-2 leading-7">先看一步，再自己走一步，然后换个位置。棋谱可以看，也可以照着走。</p>
          <div className="mt-4">
            <Rhyme lines={CHECKERS_RHYME.lines} compact />
          </div>
          <div className="mt-3">
            <Link to={cursor ? `/checkers/learn/${cursor.lessonId}` : `/checkers/learn/${CHECKERS_LESSONS[0].id}`} className={buttonClass('primary')}>
              {cursor ? '继续学棋' : '开始学棋'}
            </Link>
          </div>
        </header>
        <section className="space-y-2">
          <h2 className="font-serif text-2xl text-title">课程</h2>
          {CHECKERS_LESSONS.map((lesson, index) => (
            <Link key={lesson.id} to={`/checkers/learn/${lesson.id}`} className="block rounded-2xl border border-panel-line bg-panel px-4 py-3">
              <span className="text-title">{index + 1}. {lesson.title}</span>
              <span className="mt-1 block text-sm leading-6">{lesson.summary}</span>
              <span className="mt-1 block text-sm text-accent">
                {completed.includes(lesson.id) ? '已完成' : cursor?.lessonId === lesson.id ? '继续学' : '未开始'}
              </span>
            </Link>
          ))}
        </section>
        <section id="records" className="space-y-2">
          <h2 ref={recordsHeading} tabIndex={-1} className="scroll-mt-4 font-serif text-2xl text-title">棋谱</h2>
          {CHECKERS_RECORDS.map((record) => {
            const progress = records[record.id]
            return (
              <Link key={record.id} to={`/checkers/record/${record.id}`} className="block rounded-2xl border border-panel-line bg-panel px-4 py-3">
                <span className="text-title">{record.title}</span>
                <span className="mt-1 block text-sm leading-6">{record.summary}</span>
                <span className="mt-1 block text-sm text-accent">
                  {progress?.followed ? '已跟完' : progress?.watched ? '已看过' : '未看'}
                </span>
              </Link>
            )
          })}
        </section>
      </div>
    </main>
  )
}
