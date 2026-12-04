import { describe, expect, it } from 'vitest'
import { holesIn } from '@/checkers/board'
import { createGame, createPosition } from '@/checkers/rules'
import { blockedText, campLine, stallText } from '@/checkers/text'
import { joinSentences } from '@/utils/format'

describe('跳棋对局提示', () => {
  it('开局不说明空孔和停滞，接近 100 手才提示', () => {
    const state = createGame()
    expect(campLine(state, 'coral')).not.toContain('还空')
    expect(campLine(state, 'jade')).not.toContain('还空')
    expect(blockedText(state, 'coral')).toBeNull()
    expect(blockedText(state, 'jade')).toBeNull()
    expect(stallText(state)).toBeNull()
    expect(stallText({ ...state, stall: 79 })).toBeNull()
    expect(stallText({ ...state, stall: 80 })).toContain('80')
  })

  it('已有棋子等着进营且营地没有空孔时才提示被挡', () => {
    const north = holesIn('north')
    const south = holesIn('south')
    const blocked = createPosition([
      ...north.slice(0, 9).map((item) => ({ hole: item.id, side: 'coral' as const })),
      { hole: north[9].id, side: 'jade' as const },
      { hole: south[0].id, side: 'coral' as const },
    ], 'coral')
    expect(blockedText(blocked, 'coral')).toContain('没有空孔')
    expect(campLine(blocked, 'coral')).not.toContain('还空')

    const open = createPosition([
      ...north.slice(0, 8).map((item) => ({ hole: item.id, side: 'coral' as const })),
      { hole: south[0].id, side: 'coral' as const },
    ], 'coral')
    expect(blockedText(open, 'coral')).toBeNull()
    expect(campLine(open, 'coral')).toContain('还空 2 孔')
  })
})

describe('读屏断句', () => {
  it('上一句已经有句号时不再补一个', () => {
    expect(joinSentences(['看完了。', '再走一步。'])).toBe('看完了。再走一步。')
    expect(joinSentences(['题目', '走错了'])).toBe('题目。走错了')
  })
})
