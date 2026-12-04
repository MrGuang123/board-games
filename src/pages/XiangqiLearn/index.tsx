import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { Rhyme } from '@/components/Rhyme'
import { XIANGQI_RHYME } from '@/content/rhymes'
import { XIANGQI_LESSONS } from '@/content/xiangqi/lessons'
import { sceneKey } from '@/xiangqi/study'
import { useXiangqiLearn } from '@/stores/xiangqiLearn'

export function XiangqiLearn() {
  const watched = useXiangqiLearn((state) => state.watched)
  const solved = useXiangqiLearn((state) => state.solved)
  const completed = useXiangqiLearn((state) => state.completedLessonIds)
  const cursor = useXiangqiLearn((state) => state.cursor)
  useEffect(() => { document.title = '学象棋' }, [])

  return (
    <main className="game-entry--xiangqi scene-bg h-svh overflow-auto px-4 py-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <Link to="/xiangqi" className={buttonClass()}>返回象棋</Link>
        <header>
          <h1 className="font-serif text-4xl text-title">学象棋</h1>
          <p className="mt-2 leading-7">先看一步，再自己走一着。看完和做完会分开记住。</p>
          <div className="mt-4">
            <Rhyme lines={XIANGQI_RHYME.lines} compact />
          </div>
          <div className="mt-3">
            <Link to={cursor ? `/xiangqi/learn/${cursor.lessonId}` : `/xiangqi/learn/${XIANGQI_LESSONS[0].id}`} className={buttonClass('primary')}>
              {cursor ? '继续学棋' : '开始学棋'}
            </Link>
          </div>
        </header>
        <section className="space-y-2">
          <h2 className="font-serif text-2xl text-title">课程</h2>
          {XIANGQI_LESSONS.map((lesson, index) => {
            const watches = lesson.scenes.filter((scene) => scene.role === 'watch')
            const plays = lesson.scenes.filter((scene) => scene.role === 'play')
            const seen = watches.filter((scene) => watched.includes(sceneKey(lesson.id, scene.id))).length
            const done = plays.filter((scene) => solved.includes(sceneKey(lesson.id, scene.id))).length
            return (
              <Link key={lesson.id} to={`/xiangqi/learn/${lesson.id}`} className="block rounded-2xl border border-panel-line bg-panel px-4 py-3">
                <span className="text-title">{index + 1}. {lesson.title}</span>
                <span className="mt-1 block text-sm leading-6">{lesson.summary}</span>
                <span className="mt-1 block text-sm text-accent">
                  {completed.includes(lesson.id) ? '已完成' : cursor?.lessonId === lesson.id ? '继续学' : '未开始'}
                  。看过 {seen}/{watches.length}，做过 {done}/{plays.length}
                </span>
              </Link>
            )
          })}
        </section>
      </div>
    </main>
  )
}
