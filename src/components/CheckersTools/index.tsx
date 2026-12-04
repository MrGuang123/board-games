import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Rhyme } from '@/components/Rhyme'
import { SettingChoices, SettingSwitch } from '@/components/SettingControls'
import { CHECKERS_RULES } from '@/content/checkers/rulesCopy'
import { CHECKERS_RHYME } from '@/content/rhymes'
import { useCheckersSettings } from '@/stores/checkersSettings'
import { MOTION_OPTIONS } from '@/stores/settings'
import { CONFIRM_OPTIONS } from '@/utils/confirm'

export function CheckersTools({ open, onClose }: { open: 'rules' | 'settings' | null, onClose: () => void }) {
  const sound = useCheckersSettings((state) => state.sound)
  const reducedMotion = useCheckersSettings((state) => state.reducedMotion)
  const confirm = useCheckersSettings((state) => state.confirm)

  return (
    <>
      <Modal open={open === 'rules'} title="跳棋怎么走" onClose={onClose}>
        <Rhyme lines={CHECKERS_RHYME.lines} />
        <div className="mt-4 space-y-3 text-sm leading-6">
          {CHECKERS_RULES.map((line) => <p key={line}>{line}</p>)}
        </div>
      </Modal>
      <Modal open={open === 'settings'} title="跳棋设置" onClose={onClose}>
        <div className="flex flex-col gap-2">
          <SettingSwitch label="音效" checked={sound} onChange={(value) => useCheckersSettings.getState().setSound(value)} />
        </div>
        <SettingChoices
          name="走子确认"
          group="checkers-confirm"
          options={CONFIRM_OPTIONS}
          value={confirm}
          onChange={useCheckersSettings.getState().setConfirm}
        />
        <SettingChoices
          name="减少动效"
          group="checkers-motion"
          options={MOTION_OPTIONS}
          value={reducedMotion}
          onChange={useCheckersSettings.getState().setReducedMotion}
        />
        <p className="mt-4 text-sm leading-6 text-muted">这里的设置只给跳棋用，不会改五子棋。</p>
        <div className="mt-5">
          <Button onClick={onClose}>完成</Button>
        </div>
      </Modal>
    </>
  )
}
