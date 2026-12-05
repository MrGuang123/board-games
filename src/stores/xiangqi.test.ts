import { describe, expect, it } from 'vitest'
import { createXiangqiStore } from '@/stores/xiangqi'
import { isXiangqiComputerTurn, type XiangqiMatchConfig } from '@/xiangqi/match'
import { createGame, replay } from '@/xiangqi/rules'
import { loadMatch, saveMatch, type XiangqiStorage } from '@/xiangqi/storage'
import type { Move } from '@/xiangqi/types'

function memory(): XiangqiStorage {
  const entries = new Map<string, string>()
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => { entries.set(key, value) },
  }
}

function move(fromFile: number, fromRank: number, toFile: number, toRank: number): Move {
  return { from: { file: fromFile, rank: fromRank }, to: { file: toFile, rank: toRank } }
}

const red = { mode: 'ai', level: 'advanced', human: 'red' } as const satisfies XiangqiMatchConfig
const black = { mode: 'ai', level: 'intermediate', human: 'black' } as const satisfies XiangqiMatchConfig
const redOpening = move(1, 9, 2, 7)

describe('象棋人机对局', () => {
  it('执黑时由电脑执红开局，拒绝玩家提交、非法回包和重复回包', () => {
    const store = createXiangqiStore(memory())
    store.getState().startNew(black)
    const state = store.getState()
    expect(state.game?.turn).toBe('red')
    expect(isXiangqiComputerTurn(state.game, state.config)).toBe(true)
    expect(state.confirm(redOpening)).toBe(false)
    expect(state.confirmComputer({ from: null }, state.version)).toBe(false)
    expect(state.confirmComputer(redOpening, state.version - 1)).toBe(false)
    expect(state.confirmComputer(redOpening, state.version)).toBe(true)
    expect(state.confirmComputer(redOpening, state.version)).toBe(false)
    expect(store.getState().game?.turn).toBe('black')
    expect(store.getState().canUndo).toBe(false)
    store.getState().undo()
    expect(store.getState().game?.moves).toHaveLength(1)
  })

  it('从电脑回合续局并悔掉一整回合，恢复双方吃子前的棋盘', () => {
    const storage = memory()
    const first = createXiangqiStore(storage)
    first.getState().startNew(red)
    const cannonCapture = move(1, 7, 1, 0)
    const chariotRecapture = move(0, 0, 1, 0)
    expect(first.getState().confirm(cannonCapture)).toBe(true)

    const resumed = createXiangqiStore(storage)
    const state = resumed.getState()
    expect(state.config).toEqual(red)
    expect(isXiangqiComputerTurn(state.game, state.config)).toBe(true)
    expect(state.game?.moves.at(-1)?.capture).toBe(true)
    expect(state.confirmComputer(chariotRecapture, state.version)).toBe(true)
    expect(resumed.getState().game?.moves.at(-1)?.capture).toBe(true)
    resumed.getState().undo()

    expect(resumed.getState().game).toEqual(createGame())
    expect(resumed.getState().startedAt).toBeNull()
    expect(resumed.getState().confirmComputer(chariotRecapture, state.version)).toBe(false)
    expect(loadMatch(storage).current?.moves).toEqual([])
  })

  it('终局悔棋撤掉该次完局，并恢复重复局面计数', () => {
    const storage = memory()
    const circuit = [redOpening, move(1, 0, 2, 2), move(2, 7, 1, 9), move(2, 2, 1, 0)]
    const moves = [...circuit, ...circuit]
    const finished = { config: red, moves, startedAt: 10, endedAt: 20 }
    expect(saveMatch(storage, { current: finished, lastFinished: finished })).toBeNull()
    const store = createXiangqiStore(storage)
    expect(store.getState().game?.reason).toBe('repetition')
    expect(store.getState().confirmComputer(circuit[3], store.getState().version)).toBe(false)
    store.getState().undo()
    expect(store.getState().game).toEqual(replay(moves.slice(0, 6)))
    expect(store.getState().lastFinished).toBeNull()
    expect(store.getState().endedAt).toBeNull()
    expect(loadMatch(storage).lastFinished).toBeNull()
  })

  it('重开和再来一局保留选边与难度并固定红先，双人悔棋仍退一着', () => {
    const storage = memory()
    const store = createXiangqiStore(storage)
    store.getState().startNew(black)
    const previous = store.getState().version
    store.getState().restart()
    store.getState().rematch()
    expect(store.getState().config).toEqual(black)
    expect(store.getState().game?.turn).toBe('red')
    expect(store.getState().confirmComputer(redOpening, previous)).toBe(false)

    store.getState().startNew({ mode: 'pvp' })
    expect(store.getState().confirm(redOpening)).toBe(true)
    expect(store.getState().confirm(move(1, 0, 2, 2))).toBe(true)
    store.getState().undo()
    expect(store.getState().game?.moves).toHaveLength(1)
    expect(createXiangqiStore(storage).getState().preferences).toEqual({ ...black, mode: 'pvp' })
  })
})
