import { expect, it } from 'vitest'
import type { CheckersHint } from '@/checkers/ai/hint'
import { describeHint, hintHoleCoordinate } from './hintText'

it('提示逐层给出思路、实在跳板和按顺序编号的全部落孔', () => {
  const result: CheckersHint = {
    move: { kind: 'jump', from: 'q-2r-2', path: ['q-4r-2', 'q-4r0'] },
    kind: 'jump',
    bridge: 'q-3r-2',
  }
  const [middle, end] = result.move.kind === 'jump' ? result.move.path.map(hintHoleCoordinate) : []
  const first = describeHint({ level: 1, result })
  const second = describeHint({ level: 2, result })
  const third = describeHint({ level: 3, result })

  expect(first).not.toMatch(/第\d+孔/)
  expect(second).toContain(hintHoleCoordinate(result.move.from))
  expect(second).toContain(hintHoleCoordinate('q-3r-2'))
  expect(second).not.toContain(middle)
  expect(second).not.toContain(end)
  expect(third).toContain(`推荐从${hintHoleCoordinate(result.move.from)}起跳`)
  expect(third).toContain(`第1跳向左到${middle}，第2跳向右下到${end}`)
})

it('普通一步的推荐按从上向下、每排从左到右的孔位朗读', () => {
  const result: CheckersHint = {
    move: { kind: 'step', from: 'q4r-8', to: 'q3r-7' },
    kind: 'suggestion',
  }
  expect(describeHint({ level: 3, result })).toBe('推荐从第1排第1孔向左下走到第2排第1孔。')
})
