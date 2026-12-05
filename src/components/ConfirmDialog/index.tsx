import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { beginClear } from '@/stores/session'
import { useUi } from '@/stores/ui'

export function ConfirmDialog() {
  const open = useUi((state) => state.activeDialog === 'confirmRestart')
  return (
    <Modal open={open} title="重新开始？" onClose={() => useUi.getState().closeDialog()}>
      <p className="text-sm leading-6">这局还没结束。重开会回到开局，黑方先走。</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="primary" onClick={beginClear}>
          重新开始
        </Button>
        <Button onClick={() => useUi.getState().closeDialog()}>继续下</Button>
      </div>
    </Modal>
  )
}
