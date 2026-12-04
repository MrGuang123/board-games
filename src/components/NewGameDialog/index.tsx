import { useState, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import type { AiLevel, MatchConfig, Player } from '@/game/types'
import { useGame } from '@/stores/game'
import { requestNewGame } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { cn } from '@/utils/format'

const LEVELS: { value: AiLevel; title: string; detail: string }[] = [
  { value: 'easy', title: '简单', detail: '刚学会规则，轻松上手' },
  { value: 'medium', title: '中等', detail: '攻守兼备，需要认真应对' },
  { value: 'hard', title: '高级', detail: '会算杀，适合有经验的玩家' },
]

export function NewGameDialog() {
  const open = useUi((state) => state.activeDialog === 'newGame')
  if (!open) return null
  return <NewGameForm />
}

function NewGameForm() {
  const saved = useSettings((state) => state.lastMatchConfig)
  const inProgress = useGame((state) => state.status === 'playing' && state.moves.length > 0)
  const [mode, setMode] = useState<'pvp' | 'ai'>(saved.mode)
  const [level, setLevel] = useState<AiLevel>(saved.mode === 'ai' ? saved.level : 'medium')
  const [human, setHuman] = useState<Player>(saved.mode === 'ai' ? saved.human : 'black')
  const navigate = useNavigate()
  const location = useLocation()
  const ai = mode === 'ai'

  return (
    <Modal open title="新对局" onClose={() => useUi.getState().closeDialog()}>
      <div className="space-y-4">
        <Choice
          label="模式"
          value={mode}
          options={[
            { value: 'ai', label: '人机对战' },
            { value: 'pvp', label: '双人对战' },
          ]}
          onChange={setMode}
        />
        <div
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200',
            ai ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="overflow-hidden" inert={ai ? undefined : true}>
            <div className="space-y-4">
              <div>
                <p id="level-label" className="mb-2 text-muted">
                  难度
                </p>
                <div role="radiogroup" aria-labelledby="level-label" className="grid grid-cols-3 gap-2">
                  {LEVELS.map((item) => {
                    const selected = level === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={cn(
                          'min-h-11 rounded-xl border px-2 py-2 text-left transition duration-150',
                          selected ? 'border-accent bg-accent/15 text-title' : 'border-panel-line bg-white/5 text-body',
                        )}
                        onClick={() => setLevel(item.value)}
                        onKeyDown={(event) => moveChoice(event, LEVELS, level, setLevel)}
                      >
                        <span className="block text-sm text-title">{item.title}</span>
                        <span className="mt-1 block text-xs leading-4 text-muted">{item.detail}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <Choice
                label="执子"
                value={human}
                options={[
                  { value: 'black', label: '执黑先手' },
                  { value: 'white', label: '执白后手' },
                ]}
                onChange={setHuman}
              />
              <p className="text-xs text-muted">无禁手规则下执黑更容易</p>
            </div>
          </div>
        </div>
        {inProgress ? <p className="text-accent">开始新对局将放弃当前对局</p> : null}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button
          variant="primary"
          onClick={() => {
            const config: MatchConfig = mode === 'ai' ? { mode: 'ai', level, human } : { mode: 'pvp' }
            requestNewGame(config)
            if (location.pathname !== '/play') navigate('/play')
          }}
        >
          开始
        </Button>
        <Button onClick={() => useUi.getState().closeDialog()}>取消</Button>
      </div>
    </Modal>
  )
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div>
      <p id={`${label}-label`} className="mb-2 text-muted">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={`${label}-label`} className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={cn(
                'min-h-11 rounded-xl border px-3 text-sm transition duration-150',
                selected ? 'border-accent bg-accent/15 text-title' : 'border-panel-line bg-white/5 text-body',
              )}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => moveChoice(event, options, value, onChange)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function moveChoice<T extends string>(
  event: KeyboardEvent,
  options: { value: T }[],
  value: T,
  onChange: (value: T) => void,
) {
  const index = Math.max(0, options.findIndex((option) => option.value === value))
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault()
    onChange(options[(index + 1) % options.length]!.value)
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault()
    onChange(options[(index - 1 + options.length) % options.length]!.value)
  }
}
