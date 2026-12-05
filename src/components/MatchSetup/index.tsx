import { useState } from 'react'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { SettingChoices } from '@/components/SettingControls'

type Option<Value extends string> = { value: Value; label: string }
type Preferences<Level extends string, Side extends string> = {
  mode: 'ai' | 'pvp'
  level: Level
  human: Side
}
type MatchConfig<Level extends string, Side extends string> =
  | { mode: 'pvp' }
  | { mode: 'ai'; level: Level; human: Side }

export type MatchSetupProps = { inProgress: boolean; onClose: () => void }
export type BoardMatchSetupProps = MatchSetupProps & { onStart?: () => void }

const MODES: Option<'ai' | 'pvp'>[] = [
  { value: 'ai', label: '人机对战' },
  { value: 'pvp', label: '双人对战' },
]

export function MatchSetup<Level extends string, Side extends string>({
  initial,
  levels,
  sides,
  inProgress,
  note,
  onClose,
  onStart,
}: MatchSetupProps & {
  initial: Preferences<Level, Side>
  levels: Option<Level>[]
  sides: Option<Side>[]
  note?: string
  onStart: (config: MatchConfig<Level, Side>) => void
}) {
  const [mode, setMode] = useState(initial.mode)
  const [level, setLevel] = useState(initial.level)
  const [human, setHuman] = useState(initial.human)

  return (
    <Modal open title="新对局" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault()
        onStart(mode === 'ai' ? { mode, level, human } : { mode })
      }}>
        <SettingChoices name="模式" group="match-mode" options={MODES} value={mode} onChange={setMode} />
        <p className="mt-2 text-sm text-muted">人机对战中，轮到你走时可用提示。</p>
        {mode === 'ai' ? (
          <>
            <SettingChoices name="难度" group="match-level" options={levels} value={level} onChange={setLevel} />
            <SettingChoices name="执子" group="match-side" options={sides} value={human} onChange={setHuman} />
          </>
        ) : null}
        {note ? <p className="mt-3 text-muted">{note}</p> : null}
        {inProgress ? <p className="mt-3 text-accent">开始新对局将放弃当前对局。</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" variant="primary">开始</Button>
          <Button onClick={onClose}>取消</Button>
        </div>
      </form>
    </Modal>
  )
}
