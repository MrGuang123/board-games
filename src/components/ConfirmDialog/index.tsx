import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { beginClear } from '@/stores/session'
import { useUi } from '@/stores/ui'

export function ConfirmDialog() {
  const open = useUi((state) => state.activeDialog === 'confirmRestart')
  return (
    <Modal open={open} title="重新开始" onClose={() => useUi.getState().closeDialog()}>
      <p>当前对局尚未结束，确定重新开始吗？</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="primary" onClick={beginClear}>
          确定
        </Button>
        <Button onClick={() => useUi.getState().closeDialog()}>取消</Button>
      </div>
    </Modal>
  )
}
