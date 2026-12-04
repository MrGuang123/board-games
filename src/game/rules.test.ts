import { describe, expect, it } from 'vitest'
import { STAR_POINTS } from '@/content/board'
import { createInitialState, getCell, isInside, toIndex } from '@/game/board'
import { formatPoint, parsePoint } from '@/game/notation'
import type { Cell, GameState, Player, Point } from '@/game/types'
import { findWinLines, placeStone, undoMove, undoRound } from '@/game/rules'

function at(notation: string): Point {
  const point = parsePoint(notation)
  if (!point) throw new Error(`无法解析坐标 ${notation}`)
  return point
}

function play(notations: string[]): GameState {
  let state = createInitialState()
  for (const notation of notations) {
    const result = placeStone(state, at(notation))
    if (!result.ok) throw new Error(`${notation} 被拒绝：${result.reason}`)
    state = result.state
  }
  return state
}

function notationsOf(line: Point[]): string[] {
  return line.map(formatPoint)
}

function boardWith(notations: string[], player: Player = 'black'): Cell[] {
  const board = createInitialState().board
  for (const notation of notations) board[toIndex(at(notation))] = player
  return board
}

describe('棋盘基础', () => {
  it('初始状态为空盘、黑方先手', () => {
    const state = createInitialState()
    expect(state.board).toHaveLength(225)
    expect(state.board.every((cell) => cell === null)).toBe(true)
    expect(state.moves).toEqual([])
    expect(state.currentPlayer).toBe('black')
    expect(state.status).toBe('playing')
    expect(state.winner).toBeNull()
    expect(state.winLines).toEqual([])
  })

  it('星位为 D4、L4、H8、D12、L12', () => {
    expect(STAR_POINTS.map(formatPoint)).toEqual(['D4', 'L4', 'H8', 'D12', 'L12'])
  })

  it('索引按 y × 15 + x，越界不是棋盘内', () => {
    expect(toIndex({ x: 0, y: 0 })).toBe(0)
    expect(toIndex({ x: 14, y: 0 })).toBe(14)
    expect(toIndex({ x: 0, y: 1 })).toBe(15)
    expect(isInside({ x: 0, y: 0 })).toBe(true)
    expect(isInside({ x: 14, y: 14 })).toBe(true)
    expect(isInside({ x: -1, y: 0 })).toBe(false)
    expect(isInside({ x: 0, y: 15 })).toBe(false)
    expect(isInside({ x: 1.5, y: 1 })).toBe(false)
    expect(getCell(createInitialState().board, { x: -1, y: 0 })).toBeNull()
  })
})

describe('记谱', () => {
  it('天元格式化为 H8，并可以解析回来', () => {
    expect(formatPoint({ x: 7, y: 7 })).toBe('H8')
    expect(parsePoint('H8')).toEqual({ x: 7, y: 7 })
    expect(parsePoint('h8')).toEqual({ x: 7, y: 7 })
  })

  it('225 个交叉点往返一致', () => {
    for (let y = 0; y < 15; y += 1) {
      for (let x = 0; x < 15; x += 1) {
        expect(parsePoint(formatPoint({ x, y }))).toEqual({ x, y })
      }
    }
  })

  it('拒绝非法记谱', () => {
    expect(parsePoint('A0')).toBeNull()
    expect(parsePoint('A16')).toBeNull()
    expect(parsePoint('P8')).toBeNull()
    expect(parsePoint('H')).toBeNull()
  })
})

describe('T1–T21 规则用例', () => {
  it('T1 空棋盘第一手落在 H8', () => {
    const result = placeStone(createInitialState(), at('H8'))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.currentPlayer).toBe('white')
    expect(result.state.moves).toHaveLength(1)
    expect(result.state.status).toBe('playing')
    expect(getCell(result.state.board, at('H8'))).toBe('black')
  })

  it('T2 在已有棋子的点落子', () => {
    const state = play(['H8'])
    const snapshot = structuredClone(state)
    const result = placeStone(state, at('H8'))
    expect(result).toEqual({ ok: false, reason: 'occupied' })
    expect(state).toEqual(snapshot)
  })

  it('T3 x 或 y 为 -1 或 15', () => {
    const state = createInitialState()
    const snapshot = structuredClone(state)
    for (const point of [
      { x: -1, y: 0 },
      { x: 0, y: -1 },
      { x: 15, y: 0 },
      { x: 0, y: 15 },
    ]) {
      expect(placeStone(state, point)).toEqual({ ok: false, reason: 'out_of_bounds' })
    }
    expect(state).toEqual(snapshot)
  })

  it('T4 连续合法落子 10 手，黑白严格交替', () => {
    const notations = ['A1', 'C1', 'E1', 'G1', 'I1', 'K1', 'M1', 'O1', 'A3', 'C3']
    const state = play(notations)
    expect(state.moves).toHaveLength(10)
    state.moves.forEach((move, index) => {
      const expected: Player = index % 2 === 0 ? 'black' : 'white'
      expect(move.player).toBe(expected)
    })
    expect(state.currentPlayer).toBe('black')
  })

  it('T5 黑子横向 A1–E1（贴边）', () => {
    const state = play(['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'D1', 'G15', 'E1'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['A1', 'B1', 'C1', 'D1', 'E1']])
  })

  it('T6 黑子竖向 O11–O15（贴角）', () => {
    const state = play(['O11', 'A1', 'O12', 'C1', 'O13', 'E1', 'O14', 'G1', 'O15'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['O11', 'O12', 'O13', 'O14', 'O15']])
  })

  it('T7 黑子左下—右上斜 A1–E5', () => {
    const state = play(['A1', 'O15', 'B2', 'O13', 'C3', 'O11', 'D4', 'O9', 'E5'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['A1', 'B2', 'C3', 'D4', 'E5']])
  })

  it('T8 黑子左上—右下斜 A15–E11', () => {
    const state = play(['A15', 'A1', 'B14', 'C1', 'C13', 'E1', 'D12', 'G1', 'E11'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['A15', 'B14', 'C13', 'D12', 'E11']])
  })

  it('T9 已有 D8、E8、G8、H8，补 F8', () => {
    const state = play(['D8', 'A1', 'E8', 'C1', 'G8', 'E1', 'H8', 'G1', 'F8'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['D8', 'E8', 'F8', 'G8', 'H8']])
  })

  it('T10 补成 6 连', () => {
    const state = play(['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'E1', 'G15', 'F1', 'I15', 'D1'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['A1', 'B1', 'C1', 'D1', 'E1', 'F1']])
  })

  it('T11 两端被白子堵住仍判黑胜', () => {
    const state = play(['D8', 'C8', 'E8', 'I8', 'F8', 'A1', 'G8', 'C1', 'H8'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([['D8', 'E8', 'F8', 'G8', 'H8']])
  })

  it('T12 四连且两端都是白子，不胜', () => {
    const state = play(['D8', 'C8', 'E8', 'H8', 'F8', 'A1', 'G8'])
    expect(state.status).toBe('playing')
    expect(state.winner).toBeNull()
    expect(state.winLines).toEqual([])
    expect(findWinLines(state.board, at('G8'))).toEqual([])
  })

  it('T13 一维索引连续但二维不相连时不胜', () => {
    const wrappedRow = boardWith(['L1', 'M1', 'N1', 'O1', 'A2'])
    expect(findWinLines(wrappedRow, at('O1'))).toEqual([])
    expect(findWinLines(wrappedRow, at('A2'))).toEqual([])

    const wrappedDiagonal = boardWith(['B1', 'A2', 'O2', 'N3', 'M4'])
    for (const notation of ['B1', 'A2', 'O2', 'N3', 'M4']) {
      expect(findWinLines(wrappedDiagonal, at(notation))).toEqual([])
    }
  })

  it('T14 十字同时两条胜利连线', () => {
    const state = play([
      'F8',
      'A15',
      'G8',
      'C15',
      'I8',
      'E15',
      'J8',
      'G15',
      'H6',
      'A13',
      'H7',
      'C13',
      'H9',
      'E13',
      'H10',
      'G13',
      'H8',
    ])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('black')
    expect(state.winLines.map(notationsOf)).toEqual([
      ['F8', 'G8', 'H8', 'I8', 'J8'],
      ['H6', 'H7', 'H8', 'H9', 'H10'],
    ])
  })

  it('T15 按图案下满 225 手为平局，中途不判胜', () => {
    const blacks: Point[] = []
    const whites: Point[] = []
    for (let y = 0; y < 15; y += 1) {
      for (let x = 0; x < 15; x += 1) {
        const bucket = (x + 2 * y) % 4 === 0 || (x + 2 * y) % 4 === 1 ? blacks : whites
        bucket.push({ x, y })
      }
    }
    expect(blacks).toHaveLength(113)
    expect(whites).toHaveLength(112)

    let state = createInitialState()
    for (let i = 0; i < 112; i += 1) {
      const blackMove = placeStone(state, blacks[i]!)
      expect(blackMove.ok).toBe(true)
      if (!blackMove.ok) return
      expect(blackMove.state.status).toBe('playing')
      const whiteMove = placeStone(blackMove.state, whites[i]!)
      expect(whiteMove.ok).toBe(true)
      if (!whiteMove.ok) return
      expect(whiteMove.state.status).toBe('playing')
      state = whiteMove.state
    }
    const last = placeStone(state, blacks[112]!)
    expect(last.ok).toBe(true)
    if (!last.ok) return
    expect(last.state.status).toBe('draw')
    expect(last.state.winner).toBeNull()
    expect(last.state.moves.filter((move) => move.player === 'black')).toHaveLength(113)
    expect(last.state.moves.filter((move) => move.player === 'white')).toHaveLength(112)
  })

  it('T16 第 225 手既成五又下满时判胜', () => {
    const isBlack = (x: number, y: number) => {
      if ((x === 2 && y === 0) || (x === 3 && y === 0)) return true
      if ((x === 0 && y === 14) || (x === 1 && y === 14)) return false
      const value = (x + 2 * y) % 4
      return value === 0 || value === 1
    }

    const blacks: Point[] = []
    const whites: Point[] = []
    for (let y = 0; y < 15; y += 1) {
      for (let x = 0; x < 15; x += 1) {
        if (x === 2 && y === 0) continue
        const bucket = isBlack(x, y) ? blacks : whites
        bucket.push({ x, y })
      }
    }
    expect(blacks).toHaveLength(112)
    expect(whites).toHaveLength(112)

    let state = createInitialState()
    for (let i = 0; i < 112; i += 1) {
      const blackMove = placeStone(state, blacks[i]!)
      expect(blackMove.ok).toBe(true)
      if (!blackMove.ok) return
      expect(blackMove.state.status).toBe('playing')
      const whiteMove = placeStone(blackMove.state, whites[i]!)
      expect(whiteMove.ok).toBe(true)
      if (!whiteMove.ok) return
      expect(whiteMove.state.status).toBe('playing')
      state = whiteMove.state
    }

    const last = placeStone(state, at('C1'))
    expect(last.ok).toBe(true)
    if (!last.ok) return
    expect(last.state.status).toBe('won')
    expect(last.state.winner).toBe('black')
    expect(last.state.moves).toHaveLength(225)
    expect(last.state.winLines.map(notationsOf)).toContainEqual(['A1', 'B1', 'C1', 'D1', 'E1', 'F1'])
  })

  it('T17 终局后再落子', () => {
    const state = play(['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'D1', 'G15', 'E1'])
    const snapshot = structuredClone(state)
    expect(placeStone(state, at('H8'))).toEqual({ ok: false, reason: 'game_over' })
    expect(state).toEqual(snapshot)
  })

  it('T18 下 3 手后悔棋', () => {
    const state = play(['A1', 'C3', 'E5'])
    const next = undoMove(state)
    expect(next.moves).toHaveLength(2)
    expect(getCell(next.board, at('E5'))).toBeNull()
    expect(next.currentPlayer).toBe('black')
    expect(next.status).toBe('playing')
  })

  it('T19 悔掉制胜的一手', () => {
    const state = play(['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'D1', 'G15', 'E1'])
    const next = undoMove(state)
    expect(next.status).toBe('playing')
    expect(next.winner).toBeNull()
    expect(next.winLines).toEqual([])
    expect(next.currentPlayer).toBe('black')
    expect(getCell(next.board, at('E1'))).toBeNull()
  })

  it('T20 空棋盘悔棋', () => {
    const state = createInitialState()
    expect(undoMove(state)).toBe(state)
  })

  it('T21 placeStone 与 undoMove 不修改入参', () => {
    const state = play(['H8', 'A1'])
    const board = state.board
    const snapshot = structuredClone(state)

    const placed = placeStone(state, at('H9'))
    expect(placed.ok).toBe(true)
    expect(state).toEqual(snapshot)
    expect(state.board).toBe(board)

    const undone = undoMove(state)
    expect(undone).not.toBe(state)
    expect(state).toEqual(snapshot)
    expect(state.board).toBe(board)

    const blocked = placeStone(state, at('H8'))
    expect(blocked.ok).toBe(false)
    expect(state).toEqual(snapshot)
    expect(state.board).toBe(board)
  })

  it('T22 玩家执黑，双方各一手后按回合悔棋', () => {
    const state = play(['H8', 'I8'])
    const next = undoRound(state, 'black')
    expect(next.moves).toEqual([])
    expect(next.currentPlayer).toBe('black')
    expect(next.status).toBe('playing')
  })

  it('T23 玩家刚落子、对手尚未应手', () => {
    const state = play(['H8', 'I8', 'J8'])
    const next = undoRound(state, 'black')
    expect(next.moves).toHaveLength(2)
    expect(next.currentPlayer).toBe('black')
    expect(getCell(next.board, at('J8'))).toBeNull()
  })

  it('T24 玩家执白，棋盘上只有对手第一手', () => {
    const state = play(['H8'])
    expect(undoRound(state, 'white')).toBe(state)
  })

  it('T25 对手制胜后按回合悔棋', () => {
    const state = play(['A1', 'A15', 'C1', 'B15', 'E1', 'C15', 'G1', 'D15', 'I1', 'E15'])
    expect(state.status).toBe('won')
    expect(state.winner).toBe('white')
    const next = undoRound(state, 'black')
    expect(next.status).toBe('playing')
    expect(next.winner).toBeNull()
    expect(next.winLines).toEqual([])
    expect(next.currentPlayer).toBe('black')
    expect(next.moves).toHaveLength(8)
  })

  it('T26 玩家下出制胜一手后只撤销这一手', () => {
    const state = play(['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'D1', 'G15', 'E1'])
    expect(state.status).toBe('won')
    const next = undoRound(state, 'black')
    expect(next.status).toBe('playing')
    expect(next.currentPlayer).toBe('black')
    expect(next.moves).toHaveLength(8)
    expect(getCell(next.board, at('E1'))).toBeNull()
  })
})
