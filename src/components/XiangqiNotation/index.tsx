import { buttonClass } from '@/components/Button/styles'
import { listNotations } from '@/xiangqi/notation'
import type { Move } from '@/xiangqi/types'

export function XiangqiNotation({ moves, index, onSelect }: { moves: Move[], index: number, onSelect: (index: number) => void }) {
  const notes = listNotations(moves)
  return (
    <ol className="min-h-0 space-y-1 overflow-auto" aria-label="全部着法">
      <li>
        <button type="button" className={buttonClass(index === 0 ? 'primary' : 'secondary', 'w-full justify-start')} aria-current={index === 0 ? 'step' : undefined} onClick={() => onSelect(0)}>
          开局
        </button>
      </li>
      {notes.map((note, ply) => {
        const number = Math.floor(ply / 2) + 1
        const prefix = ply % 2 === 0 ? `${number}.` : `${number}…`
        const current = index === ply + 1
        return (
          <li key={`${note.line}-${ply}`}>
            <button
              type="button"
              className={buttonClass(current ? 'primary' : 'secondary', 'w-full justify-start')}
              aria-current={current ? 'step' : undefined}
              onClick={() => onSelect(ply + 1)}
            >
              {prefix} {note.line}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
