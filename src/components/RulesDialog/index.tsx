import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Rhyme } from '@/components/Rhyme'
import { learningLink } from '@/content/learn'
import { GOMOKU_RHYME } from '@/content/rhymes'
import { useLearn } from '@/stores/learn'
import { useUi } from '@/stores/ui'

export function RulesDialog() {
  const open = useUi((state) => state.activeDialog === 'rules')
  const navigate = useNavigate()
  return (
    <Modal open={open} title="玩法说明" onClose={() => useUi.getState().closeDialog()}>
      <Rhyme lines={GOMOKU_RHYME.lines} />
      <div className="mt-4 space-y-3 text-body">
        <p>自由五子棋，无禁手。15×15 棋盘，黑方先手，双方轮流在空交叉点各落一子。</p>
        <p>横、竖、斜任意方向连成五子或更长即获胜，长连也算胜。棋盘下满仍无人成五为平局。</p>
        <p>点交叉点落子。开启触屏确认后，先点一下选中，再点同一点或按「落子」。方向键可选点，回车或空格落子。</p>
        <p>3D 棋盘可以拖动旋转、双指缩放。设置里可切换到平面棋盘。</p>
        <p>人机有初级、中级、高级三档。悔棋会回到你上一步之前。</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button
          variant="primary"
          onClick={() => {
            useUi.getState().closeDialog()
            navigate(learningLink(useLearn.getState().progress).to)
          }}
        >
          学棋
        </Button>
        <Button onClick={() => useUi.getState().closeDialog()}>知道了</Button>
      </div>
    </Modal>
  )
}
