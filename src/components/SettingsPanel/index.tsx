import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { SettingChoices, SettingSwitch } from '@/components/SettingControls'
import { MOTION_OPTIONS, type BoardView, type Presentation } from '@/stores/settings'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { CONFIRM_OPTIONS } from '@/utils/confirm'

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
  const confirm = useSettings((state) => state.confirm)
  const reducedMotion = useSettings((state) => state.reducedMotion)
  const boardView = useSettings((state) => state.boardView)
  const presentation = useSettings((state) => state.presentation)

  return (
    <Modal open={open} title="设置" onClose={() => useUi.getState().closeDialog()}>
      <div className="flex flex-col gap-2">
        <SettingSwitch label="音效" checked={sound} onChange={(value) => useSettings.getState().setSound(value)} />
        <SettingSwitch
          label="显示坐标"
          checked={showCoordinates}
          onChange={(value) => useSettings.getState().setShowCoordinates(value)}
        />
      </div>
      <SettingChoices name="走子确认" group="gomoku-confirm" options={CONFIRM_OPTIONS} value={confirm} onChange={useSettings.getState().setConfirm} />
      <SettingChoices name="棋盘" group="gomoku-board" options={BOARD_VIEWS} value={boardView} onChange={useSettings.getState().setBoardView} />
      <SettingChoices name="表现" group="gomoku-presentation" options={PRESENTATIONS} value={presentation} onChange={useSettings.getState().setPresentation} />
      <SettingChoices name="减少动效" group="gomoku-motion" options={MOTION_OPTIONS} value={reducedMotion} onChange={useSettings.getState().setReducedMotion} />
      <div className="mt-5">
        <Button onClick={() => useUi.getState().closeDialog()}>完成</Button>
      </div>
    </Modal>
  )
}
