import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { Rhyme } from '@/components/Rhyme'
import { GOMOKU_RHYME } from '@/content/rhymes'
import { LeaveMatchUi } from '@/components/LearnDesk'
import { GUIDE_SECTIONS } from '@/content/learn'
import type { GuideBlock } from '@/learn/types'

export function LearnGuide() {
  return (
    <main className="scene-bg h-svh overflow-x-hidden overflow-y-auto">
      <LeaveMatchUi />
      <article className="mx-auto w-full max-w-2xl px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Link to="/learn" className={buttonClass('secondary')}>
          返回学棋
        </Link>
        <h1 className="mt-6 font-serif text-4xl text-title">怎么下</h1>
        <div className="mt-4">
          <Rhyme lines={GOMOKU_RHYME.lines} compact />
        </div>
        {GUIDE_SECTIONS.map((section, index) => (
          <section key={section.id} className="mt-8">
            <h2 className="font-serif text-2xl text-title">
              {index + 1}. {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-body">
              {section.blocks.map((block, blockIndex) => (
                <GuideBlockView key={blockIndex} block={block} />
              ))}
            </div>
          </section>
        ))}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/learn/lesson/first-move" className={buttonClass('primary')}>
            去做第一课
          </Link>
          <Link to="/learn/record/rec-opening" className={buttonClass('secondary')}>
            看开局那一谱
          </Link>
        </div>
      </article>
    </main>
  )
}

function GuideBlockView({ block }: { block: GuideBlock }) {
  if (block.kind === 'p') return <p>{block.text}</p>
  if (block.kind === 'ol') {
    return (
      <ol className="list-decimal space-y-2 pl-5">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    )
  }
  return (
    <ul className="space-y-3">
      {block.rows.map((row) => (
        <li key={row.name} className="rounded-2xl border border-panel-line bg-white/5 p-3">
          <p className="text-title">{row.name}</p>
          <p className="mt-1 tracking-widest text-accent">{row.shape}</p>
          <p className="mt-1 text-sm">{row.note}</p>
        </li>
      ))}
    </ul>
  )
}
