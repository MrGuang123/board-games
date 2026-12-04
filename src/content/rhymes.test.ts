import { describe, expect, it } from 'vitest'
import {
  CHECKERS_RHYME,
  GOMOKU_RHYME,
  XIANGQI_RHYME,
  checkersRhymeLine,
  gomokuRhymeLine,
  xiangqiRhymeLine,
} from '@/content/rhymes'

describe('口诀', () => {
  it('三首口诀各自四句', () => {
    expect(GOMOKU_RHYME.lines).toEqual([
      '黑先白后轮流下，',
      '交叉点上放一颗。',
      '横竖斜斜连五子，',
      '更长一点也算赢。',
    ])
    expect(CHECKERS_RHYME.lines[2]).toBe('连着跳，能拐弯，')
    expect(XIANGQI_RHYME.lines[0]).toBe('马走日，象走田，')
  })

  it('课里只引用对得上的一句', () => {
    expect(gomokuRhymeLine('first-move', 'start')).toBe('交叉点上放一颗。')
    expect(gomokuRhymeLine('connect-five', 'row')).toBe('横竖斜斜连五子，')
    expect(gomokuRhymeLine('connect-five', 'long-line')).toBe('更长一点也算赢。')
    expect(gomokuRhymeLine('block-four', 'row')).toBeNull()
    expect(checkersRhymeLine('jump')).toBe('跳过邻居不吃子。')
    expect(checkersRhymeLine('bridge')).toBeNull()
    expect(xiangqiRhymeLine('play-horse')).toBe('马走日')
    expect(xiangqiRhymeLine('face')).toBeNull()
  })
})