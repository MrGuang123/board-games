import { describe, expect, it } from 'vitest'
import { chooseMove } from '@/ai'
import { packBoard, playerCode, toPoint, winningIndices } from '@/ai/evaluate'
import { createInitialState } from '@/game/board'
import { formatPoint, parsePoint } from '@/game/notation'
import { placeStone } from '@/game/rules'
import type { GameState, Player } from '@/game/types'

function at(notation: string) {
  const point = parsePoint(notation)
  if (!point) throw new Error(notation)
  return point
}

function position(black: string[], white: string[], current: Player): GameState {
  const board = Array.from({ length: 225 }, () => null) as GameState['board']
  const moves: GameState['moves'] = []
  const put = (notation: string, player: Player) => {
    const point = at(notation)
    board[point.y * 15 + point.x] = player
    moves.push({ point, player })
  }
  const count = Math.max(black.length, white.length)
  for (let index = 0; index < count; index += 1) {
    const blackStone = black[index]
    const whiteStone = white[index]
    if (blackStone) put(blackStone, 'black')
    if (whiteStone) put(whiteStone, 'white')
  }
  return {
    board,
    moves,
    currentPlayer: current,
    status: 'playing',
    winner: null,
    winLines: [],
  }
}

function play(level: 'easy' | 'medium' | 'hard', state: GameState, seed = 1) {
  return chooseMove({ state, level, seed, budgetMs: level === 'hard' ? 400 : undefined }).point
}

function within(point: { x: number; y: number }, origin: string, distance: number) {
  const center = at(origin)
  return Math.max(Math.abs(point.x - center.x), Math.abs(point.y - center.y)) <= distance
}

function forceLine(start: GameState, budgetMs = 400): string[] {
  let state = start
  const played: string[] = []
  for (let step = 0; step < 12 && state.status === 'playing'; step += 1) {
    const point = chooseMove({ state, level: 'hard', seed: 1, budgetMs }).point
    const placed = placeStone(state, point)
    if (!placed.ok) throw new Error(formatPoint(point))
    state = placed.state
    played.push(formatPoint(point))
    if (state.status !== 'playing') break
    const attacker = playerCode(state.currentPlayer === 'black' ? 'white' : 'black')
    const blocks = winningIndices(packBoard(state), attacker)
    if (blocks.length === 0) break
    const reply = placeStone(state, toPoint(blocks[0]!))
    if (!reply.ok) break
    state = reply.state
  }
  return played
}

describe('AI 引擎', () => {
  it('AT1 空棋盘，中等和高级下天元，简单在周围一格内', () => {
    const state = createInitialState()
    expect(formatPoint(play('medium', state))).toBe('H8')
    expect(formatPoint(play('hard', state))).toBe('H8')
    for (let seed = 1; seed <= 20; seed += 1) {
      expect(within(play('easy', state, seed), 'H8', 1)).toBe(true)
    }
  })

  it('AT2 应对天元时落在周围一格内', () => {
    const state = position(['H8'], [], 'white')
    for (const level of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 12; seed += 1) {
        expect(within(play(level, state, seed), 'H8', 1)).toBe(true)
      }
    }
  })

  it('AT3 能成五就成五', () => {
    const state = position(['D5', 'E5', 'F5', 'G5'], ['C5', 'A1', 'O15'], 'black')
    for (const level of ['easy', 'medium', 'hard'] as const) {
      expect(formatPoint(play(level, state))).toBe('H5')
    }
  })

  it('AT4 堵住对方成五，简单会偶尔看漏', () => {
    const state = position(['C8', 'A1', 'O15', 'A15'], ['D8', 'E8', 'F8', 'G8'], 'black')
    expect(formatPoint(play('medium', state))).toBe('H8')
    expect(formatPoint(play('hard', state))).toBe('H8')
    let blocked = 0
    for (let seed = 1; seed <= 1000; seed += 1) {
      if (formatPoint(play('easy', state, seed)) === 'H8') blocked += 1
    }
    expect(blocked / 1000).toBeGreaterThanOrEqual(0.7)
    expect(blocked / 1000).toBeLessThanOrEqual(0.9)
  })

  it('AT5 双方都能成五时先走自己的', () => {
    const state = position(['A1', 'B1', 'C1', 'D1'], ['A15', 'B15', 'C15', 'D15'], 'black')
    for (const level of ['easy', 'medium', 'hard'] as const) {
      expect(formatPoint(play(level, state))).toBe('E1')
    }
  })

  it('AT6 中等和高级封住活三的两端', () => {
    const state = position(['A1', 'O15', 'A15', 'C3'], ['G8', 'H8', 'I8', 'C13'], 'black')
    for (const level of ['medium', 'hard'] as const) {
      const point = formatPoint(play(level, state))
      expect(['F8', 'J8']).toContain(point)
    }
  })

  it('AT7 自己的活三优先做成活四', () => {
    const state = position(['D4', 'E4', 'F4', 'A1'], ['D10', 'E10', 'F10', 'O15'], 'black')
    for (const level of ['medium', 'hard'] as const) {
      const point = formatPoint(play(level, state))
      expect(['C4', 'G4']).toContain(point)
    }
  })

  it('AT8 双冲四下在交点', () => {
    const state = position(['E8', 'F8', 'G8', 'H5', 'H6', 'H7'], ['D8', 'H4'], 'black')
    expect(formatPoint(play('medium', state))).toBe('H8')
    expect(formatPoint(play('hard', state))).toBe('H8')
  })

  it('AT9 高级能走出 2 步、3 步和 5 步冲四', () => {
    // 2 步：H8 同时形成横向、纵向两个冲四。对方只能堵一头，另一头再下一手成五。
    const two = position(['E8', 'F8', 'G8', 'H5', 'H6', 'H7'], ['D8', 'H4'], 'black')
    const twoLine = forceLine(two)
    expect(twoLine[0]).toBe('H8')
    expect(twoLine).toHaveLength(2)

    // 3 步：先 G7 冲四，对方必应 H7；再 I9 形成双冲四，第三手成五。
    const three = position(
      ['D7', 'E7', 'F7', 'H8', 'J10', 'F9', 'G9', 'H9'],
      ['C7', 'F6', 'E9'],
      'black',
    )
    const threeLine = forceLine(three)
    expect(threeLine[0]).toBe('G7')
    expect(threeLine).toHaveLength(3)

    // 5 步：D2 冲四（白应 D3），C2 冲四（白应 E2），C5 冲四（白应 E7），
    // C3 冲四（白应 C1），C6 成五。周围白子用来挡住更短的算杀。
    const five = position(
      ['A3', 'B3', 'D4', 'D5', 'D6', 'B2', 'A2', 'B4', 'C4'],
      ['D7', 'A6', 'E6', 'F4', 'B5', 'E5'],
      'black',
    )
    expect(forceLine(five)).toEqual(['D2', 'C2', 'C5', 'C3', 'C6'])
  })

  it('AT10 随机中局的落点都合法', () => {
    let seed = 7
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let game = 0; game < 1000; game += 1) {
      let state = createInitialState()
      const target = 10 + Math.floor(random() * 71)
      while (state.moves.length < target && state.status === 'playing') {
        const empty: { x: number; y: number }[] = []
        for (let y = 0; y < 15; y += 1) {
          for (let x = 0; x < 15; x += 1) if (state.board[y * 15 + x] === null) empty.push({ x, y })
        }
        const point = empty[Math.floor(random() * empty.length)]!
        const placed = placeStone(state, point)
        if (!placed.ok) break
        if (placed.state.status !== 'playing') break
        state = placed.state
      }
      if (state.status !== 'playing' || state.moves.length < 10) {
        game -= 1
        continue
      }
      for (const level of ['easy', 'medium', 'hard'] as const) {
        const point = chooseMove({ state, level, seed: game + 1, budgetMs: level === 'hard' ? 80 : undefined }).point
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThan(15)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThan(15)
        expect(state.board[point.y * 15 + point.x]).toBeNull()
      }
    }
  }, 180_000)

  it('AT11 相同输入结果相同', () => {
    const state = position(['H8', 'I8', 'G9', 'J7', 'F8', 'K8'], ['H7', 'G8', 'I9', 'F7', 'J9', 'E9'], 'black')
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const clock = () => {
        let time = 0
        return () => {
          time += 1
          return time
        }
      }
      const first = chooseMove({ state, level, seed: 42, budgetMs: 300, now: clock() })
      const second = chooseMove({ state, level, seed: 42, budgetMs: 300, now: clock() })
      expect(second.point).toEqual(first.point)
    }
  })

  it('AT12 单步耗时在预算内', () => {
    let state = createInitialState()
    const script = ['H8', 'H9', 'I8', 'G8', 'G7', 'I7', 'F8', 'J8', 'H7', 'H6', 'G9', 'I9', 'F9', 'J9', 'E8', 'K8']
    for (const notation of script) {
      const placed = placeStone(state, at(notation))
      if (!placed.ok || placed.state.status !== 'playing') break
      state = placed.state
    }
    const easy = chooseMove({ state, level: 'easy', seed: 3 })
    const medium = chooseMove({ state, level: 'medium', seed: 3 })
    const hard = chooseMove({ state, level: 'hard', seed: 3, budgetMs: 1500 })
    expect(easy.stats.ms).toBeLessThan(50)
    expect(medium.stats.ms).toBeLessThan(100)
    expect(hard.stats.ms).toBeLessThanOrEqual(1600)
  })
})
