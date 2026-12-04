import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isAiTurn } from '@/game/match'
import { MATCH_STORAGE_KEY, type MatchStorage } from '@/game/matchStorage'
import { parsePoint } from '@/game/notation'
import { explainReplayMove, replayMoves } from '@/game/replay'
import { createGameStore, useGame } from '@/stores/game'

function at(notation: string) {
  const point = parsePoint(notation)
  if (!point) throw new Error(notation)
  return point
}

const WIN = ['A1', 'A15', 'B1', 'C15', 'C1', 'E15', 'D1', 'G15', 'E1']

function memoryStorage(): MatchStorage {
  const records = new Map<string, string>()
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
  }
}

describe('对局 store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    useGame.getState().start({ mode: 'pvp' })
  })

  it('落子换手，并只在第一手记录开始时间', () => {
    expect(useGame.getState().place(at('H8')).ok).toBe(true)
    expect(useGame.getState().moves).toHaveLength(1)
    expect(useGame.getState().currentPlayer).toBe('white')
    expect(useGame.getState().startedAt).toBe(1_000)
    expect(useGame.getState().endedAt).toBeNull()

    vi.setSystemTime(4_000)
    useGame.getState().place(at('H9'))
    expect(useGame.getState().startedAt).toBe(1_000)
    expect(useGame.getState().currentPlayer).toBe('black')
  })

  it('占用与终局后拒绝落子，且不改计时', () => {
    useGame.getState().place(at('H8'))
    expect(useGame.getState().place(at('H8'))).toEqual({ ok: false, reason: 'occupied' })
    expect(useGame.getState().moves).toHaveLength(1)

    useGame.getState().restart()
    vi.setSystemTime(2_000)
    for (const notation of WIN) useGame.getState().place(at(notation))
    expect(useGame.getState().status).toBe('won')
    expect(useGame.getState().endedAt).toBe(2_000)
    expect(useGame.getState().startedAt).toBe(2_000)

    vi.setSystemTime(9_000)
    expect(useGame.getState().place(at('O1'))).toEqual({ ok: false, reason: 'game_over' })
    expect(useGame.getState().endedAt).toBe(2_000)
    expect(useGame.getState().moves).toHaveLength(WIN.length)
  })

  it('悔棋退回一手', () => {
    useGame.getState().place(at('A1'))
    useGame.getState().place(at('C3'))
    useGame.getState().place(at('E5'))
    useGame.getState().undo()
    const state = useGame.getState()
    expect(state.moves).toHaveLength(2)
    expect(state.currentPlayer).toBe('black')
    expect(state.board[at('E5').y * 15 + at('E5').x]).toBeNull()
    expect(state.startedAt).toBe(1_000)
  })

  it('终局后悔棋恢复进行中并清空结束时间', () => {
    for (const notation of WIN) useGame.getState().place(at(notation))
    expect(useGame.getState().status).toBe('won')
    useGame.getState().undo()
    const state = useGame.getState()
    expect(state.status).toBe('playing')
    expect(state.winner).toBeNull()
    expect(state.winLines).toEqual([])
    expect(state.endedAt).toBeNull()
    expect(state.startedAt).toBe(1_000)
    expect(state.currentPlayer).toBe('black')
  })

  it('空盘悔棋不变；悔光后开始时间归零', () => {
    useGame.getState().undo()
    expect(useGame.getState().startedAt).toBeNull()
    expect(useGame.getState().moves).toEqual([])

    useGame.getState().place(at('H8'))
    useGame.getState().undo()
    expect(useGame.getState().moves).toEqual([])
    expect(useGame.getState().startedAt).toBeNull()
    expect(useGame.getState().currentPlayer).toBe('black')
  })

  it('重开清空棋盘、胜负和用时', () => {
    useGame.getState().place(at('H8'))
    const before = useGame.getState().restartCount
    useGame.getState().restart()
    const next = useGame.getState()
    expect(next.moves).toEqual([])
    expect(next.status).toBe('playing')
    expect(next.currentPlayer).toBe('black')
    expect(next.startedAt).toBeNull()
    expect(next.endedAt).toBeNull()
    expect(next.winner).toBeNull()
    expect(next.restartCount).toBe(before + 1)
  })

  it('人机悔棋退回玩家上一手之前，并递增版本号', () => {
    useGame.getState().start({ mode: 'ai', level: 'medium', human: 'black' })
    const version = useGame.getState().version
    useGame.getState().place(at('H8'))
    useGame.getState().place(at('H9'))
    useGame.getState().undo()
    const state = useGame.getState()
    expect(state.moves).toEqual([])
    expect(state.currentPlayer).toBe('black')
    expect(state.version).toBe(version + 3)
  })

  it('玩家执白且只有 AI 第一手时不能悔棋', () => {
    useGame.getState().start({ mode: 'ai', level: 'hard', human: 'white' })
    useGame.getState().place(at('H8'))
    const version = useGame.getState().version
    useGame.getState().undo()
    expect(useGame.getState().moves).toHaveLength(1)
    expect(useGame.getState().version).toBe(version)
  })

  it('开新对局更换配置并清空棋盘', () => {
    useGame.getState().place(at('H8'))
    useGame.getState().start({ mode: 'ai', level: 'easy', human: 'white' })
    const state = useGame.getState()
    expect(state.moves).toEqual([])
    expect(state.currentPlayer).toBe('black')
    expect(state.config).toEqual({ mode: 'ai', level: 'easy', human: 'white' })
    expect(state.startedAt).toBeNull()
  })

  it('刷新重建进行中的局面、模式、计时及 AI 回合', () => {
    const storage = memoryStorage()
    const first = createGameStore(storage)
    first.getState().start({ mode: 'ai', level: 'easy', human: 'black' })
    expect(createGameStore(storage).getState().hasActiveMatch).toBe(true)
    first.getState().place(at('H8'))

    const restored = createGameStore(storage).getState()
    expect(restored.moves).toEqual(first.getState().moves)
    expect(restored.board).toEqual(first.getState().board)
    expect(restored.config).toEqual({ mode: 'ai', level: 'easy', human: 'black' })
    expect(restored.startedAt).toBe(1_000)
    expect(isAiTurn(restored, restored.config)).toBe(true)

    restored.undo()
    const undone = createGameStore(storage).getState()
    expect(undone.moves).toEqual([])
    expect(undone.startedAt).toBeNull()
    expect(isAiTurn(undone, undone.config)).toBe(false)
  })

  it('完成棋局可刷新回看，且终局撤销和开新局分别处理历史', () => {
    const storage = memoryStorage()
    const first = createGameStore(storage)
    for (const notation of WIN) first.getState().place(at(notation))

    const restored = createGameStore(storage)
    expect(restored.getState().status).toBe('won')
    expect(restored.getState().lastFinished?.game.winLines).toEqual(restored.getState().winLines)
    restored.getState().undo()
    const resumed = createGameStore(storage)
    expect(resumed.getState().status).toBe('playing')
    expect(resumed.getState().moves).toHaveLength(8)
    expect(resumed.getState().lastFinished).toBeNull()

    resumed.getState().place(at('E1'))
    resumed.getState().start({ mode: 'pvp' })
    const newGame = createGameStore(storage).getState()
    expect(newGame.status).toBe('playing')
    expect(newGame.moves).toEqual([])
    expect(newGame.lastFinished?.game.moves).toHaveLength(9)
  })

  it('只丢弃不合法的存档，存储不可用仍可继续当前对局', () => {
    const storage = memoryStorage()
    const first = createGameStore(storage)
    for (const notation of WIN) first.getState().place(at(notation))
    first.getState().start({ mode: 'pvp' })
    first.getState().place(at('H8'))

    const corrupt = JSON.parse(storage.getItem(MATCH_STORAGE_KEY)!)
    corrupt.current.moves[0].player = 'white'
    storage.setItem(MATCH_STORAGE_KEY, JSON.stringify(corrupt))
    const restored = createGameStore(storage).getState()
    expect(restored.storageIssue).toBe('invalid')
    expect(restored.moves).toEqual([])
    expect(restored.lastFinished?.game.moves).toHaveLength(9)

    const full = createGameStore({
      getItem: storage.getItem,
      setItem: () => { throw new Error('storage full') },
    })
    expect(full.getState().place(at('H8')).ok).toBe(true)
    expect(full.getState().storageIssue).toBe('unavailable')
    expect(full.getState().moves).toHaveLength(1)
  })

  it('逐手重建局面，仅标出能挡住下一手成五的真实漏挡点', () => {
    const first = createGameStore(memoryStorage())
    for (const notation of WIN) first.getState().place(at(notation))
    const positions = replayMoves(first.getState().moves)!
    expect(positions[0]!.moves).toEqual([])
    expect(positions[8]!.winLines).toEqual([])
    expect(positions[9]!.winLines).toHaveLength(1)
    expect(explainReplayMove(positions[7]!, positions[8]!)?.points).toEqual([at('E1')])
    expect(explainReplayMove(positions[8]!, positions[9]!)?.text).toContain('赢了')

    const twoEnds = createGameStore(memoryStorage())
    for (const notation of ['D8', 'A15', 'E8', 'C15', 'F8', 'E15', 'G8', 'H8']) {
      twoEnds.getState().place(at(notation))
    }
    const twoEndsPositions = replayMoves(twoEnds.getState().moves)!
    expect(explainReplayMove(twoEndsPositions[7]!, twoEndsPositions[8]!)).toBeNull()
  })
})
