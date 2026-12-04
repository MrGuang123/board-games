import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import type { BoardView, Presentation, ReducedMotionSetting } from '@/stores/settings'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'

const MOTION: { value: ReducedMotionSetting; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'on', label: '开' },
  { value: 'off', label: '关' },
]

const BOARD_VIEWS: { value: BoardView; label: string }[] = [
  { value: '3d', label: '3D 木质棋盘' },
  { value: '2d', label: '2D 平面棋盘' },
]

const PRESENTATIONS: { value: Presentation; label: string }[] = [
  { value: 'standard', label: '标准' },
  { value: 'playful', label: '活泼' },
  { value: 'simple', label: '简洁' },
]

export function SettingsPanel() {
  const open = useUi((state) => state.activeDialog === 'settings')
  const sound = useSettings((state) => state.sound)
  const showCoordinates = useSettings((state) => state.showCoordinates)
  const touchConfirm = useSettings((state) => state.touchConfirm)
  const reducedMotion = useSettings((state) => state.reducedMotion)
  const boardView = useSettings((state) => state.boardView)
  const presentation = useSettings((state) => state.presentation)

  return (
    <Modal open={open} title="设置" onClose={() => useUi.getState().closeDialog()}>
      <div className="flex flex-col gap-2">
        <Toggle label="音效" checked={sound} onChange={(value) => useSettings.getState().setSound(value)} />
        <Toggle
          label="显示坐标"
          checked={showCoordinates}
          onChange={(value) => useSettings.getState().setShowCoordinates(value)}
        />
        <Toggle
          label="触屏落子确认"
          checked={touchConfirm}
          onChange={(value) => useSettings.getState().setTouchConfirm(value)}
        />
      </div>
      <Choices name="棋盘" options={BOARD_VIEWS} value={boardView} onChange={useSettings.getState().setBoardView} />
      <Choices name="表现" options={PRESENTATIONS} value={presentation} onChange={useSettings.getState().setPresentation} />
      <Choices name="减少动效" options={MOTION} value={reducedMotion} onChange={useSettings.getState().setReducedMotion} />
      <div className="mt-5">
        <Button onClick={() => useUi.getState().closeDialog()}>完成</Button>
      </div>
    </Modal>
  )
}

function Choices<Value extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-muted">{name}</legend>
      <div className={options.length === 2 ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-3 gap-2'}>
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center justify-center rounded-xl border border-panel-line bg-white/5 px-1 text-center text-sm text-body peer-checked:border-accent peer-checked:bg-accent peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="flex min-h-11 items-center justify-between gap-4 rounded-xl px-1 text-left"
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="switch-track" data-on={checked ? 'true' : 'false'} />
    </button>
  )
}
