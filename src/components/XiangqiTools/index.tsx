import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Rhyme } from '@/components/Rhyme'
import { SettingChoices, SettingSwitch } from '@/components/SettingControls'
import { XIANGQI_RHYME } from '@/content/rhymes'
import { XIANGQI_RULES } from '@/content/xiangqi/rulesCopy'
import { useXiangqiSettings } from '@/stores/xiangqiSettings'
import { CONFIRM_OPTIONS } from '@/utils/confirm'

export function XiangqiTools({ open, onClose }: { open: 'rules' | 'settings' | null, onClose: () => void }) {
  const sound = useXiangqiSettings((state) => state.sound)
  const confirm = useXiangqiSettings((state) => state.confirm)

  return (
    <>
      <Modal open={open === 'rules'} title="象棋怎么走" onClose={onClose}>
        <Rhyme lines={XIANGQI_RHYME.lines} />
        <div className="mt-4 space-y-3 text-sm leading-6">
          {XIANGQI_RULES.map((line) => <p key={line}>{line}</p>)}
        </div>
      </Modal>
      <Modal open={open === 'settings'} title="象棋设置" onClose={onClose}>
        <div className="flex flex-col gap-2">
          <SettingSwitch label="音效" checked={sound} onChange={(value) => useXiangqiSettings.getState().setSound(value)} />
        </div>
        <SettingChoices
          name="走子确认"
          group="xiangqi-confirm"
          options={CONFIRM_OPTIONS}
          value={confirm}
          onChange={useXiangqiSettings.getState().setConfirm}
        />
        <p className="mt-4 text-sm leading-6 text-muted">这里的设置只给象棋用。走子动效补上以后，再提供减少动效。</p>
        <div className="mt-5">
          <Button onClick={onClose}>完成</Button>
        </div>
      </Modal>
    </>
  )
}
