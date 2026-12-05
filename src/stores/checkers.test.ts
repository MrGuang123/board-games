import { describe, expect, it } from 'vitest'
import { legalMoves } from '@/checkers/rules'
import { createCheckersStore } from '@/stores/checkers'
import type { CheckersMatchConfig } from '@/checkers/match'
import { CHECKERS_MATCH_KEY, type CheckersStorage } from '@/checkers/storage'
import type { CheckersState } from '@/checkers/types'

function memory(): CheckersStorage {
  const records = new Map<string, string>()
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
  }
}

function currentGame(store: ReturnType<typeof createCheckersStore>): CheckersState {
  const game = store.getState().game
  if (!game) throw new Error('应有对局')
  return game
}

describe('跳棋重开', () => {
  it('中途重开保持本局先手，再来一局交换先手', () => {
    const store = createCheckersStore(memory())
    store.getState().startNew()
    const opened = store.getState().game
    if (!opened) throw new Error('应有对局')
    expect(store.getState().confirm(legalMoves(opened)[0])).toBe(true)
    store.getState().restart()
    expect(store.getState().game?.first).toBe('coral')
    expect(store.getState().game?.events).toEqual([])

    const restarted = store.getState().game
    if (!restarted) throw new Error('应有对局')
    expect(store.getState().confirm(legalMoves(restarted)[0])).toBe(true)
    store.getState().rematch()
    expect(store.getState().game?.first).toBe('jade')
    expect(store.getState().game?.events).toEqual([])
  })
})

describe('跳棋人机对局', () => {
  const ai: CheckersMatchConfig = { mode: 'ai', level: 'advanced', human: 'jade' }

  it('电脑先走时锁定玩家输入，拒绝非法和过期结果，开局应手不可悔', () => {
    const store = createCheckersStore(memory())
    store.getState().startNew(ai)
    const opening = legalMoves(currentGame(store))[0]
    const version = store.getState().version
    expect(currentGame(store).turn).toBe('coral')
    expect(store.getState().confirm(opening)).toBe(false)
    expect(store.getState().confirmComputer({ kind: 'jump', from: opening.from, path: null }, version)).toBe(false)
    expect(store.getState().version).toBe(version)

    store.getState().restart()
    expect(store.getState().confirmComputer(opening, version)).toBe(false)
    const freshVersion = store.getState().version
    expect(store.getState().confirmComputer(opening, freshVersion)).toBe(true)
    expect(store.getState().confirmComputer(opening, freshVersion)).toBe(false)
    expect(currentGame(store).turn).toBe('jade')
    expect(store.getState().canUndo).toBe(false)
    store.getState().undo()
    expect(currentGame(store).events).toHaveLength(1)
  })

  it('在电脑回合刷新后恢复配置，悔棋撤回玩家与电脑整手', () => {
    const storage = memory()
    const initial = createCheckersStore(storage)
    initial.getState().startNew(ai)
    expect(initial.getState().confirmComputer(legalMoves(currentGame(initial))[0], initial.getState().version)).toBe(true)
    const opened = currentGame(initial)
    expect(initial.getState().confirm(legalMoves(opened)[0])).toBe(true)

    const restored = createCheckersStore(storage)
    expect(restored.getState().config).toEqual(ai)
    expect(currentGame(restored)).toEqual(currentGame(initial))
    expect(currentGame(restored).turn).toBe('coral')
    const computer = legalMoves(currentGame(restored))[0]
    const version = restored.getState().version
    expect(restored.getState().confirmComputer(computer, version)).toBe(true)
    expect(restored.getState().canUndo).toBe(true)
    restored.getState().undo()
    expect(currentGame(restored)).toEqual(opened)
    expect(restored.getState().canUndo).toBe(false)
    expect(createCheckersStore(storage).getState().game).toEqual(opened)

    expect(restored.getState().confirm(legalMoves(opened)[0])).toBe(true)
    const inFlight = restored.getState().version
    restored.getState().undo()
    expect(restored.getState().confirmComputer(computer, inFlight)).toBe(false)
    expect(currentGame(restored)).toEqual(opened)
  })

  it('重开保留先手与设置，再来一局交换先手，双人开局仍记住人机选择', () => {
    const storage = memory()
    const store = createCheckersStore(storage)
    store.getState().startNew(ai)
    store.getState().rematch()
    expect(currentGame(store).first).toBe('jade')
    expect(store.getState().config).toEqual(ai)
    store.getState().restart()
    expect(currentGame(store).first).toBe('jade')
    store.getState().startNew({ mode: 'pvp' })
    expect(store.getState().preferences).toEqual({ mode: 'pvp', level: 'advanced', human: 'jade' })
    storage.setItem(CHECKERS_MATCH_KEY, '{')
    const restored = createCheckersStore(storage)
    expect(restored.getState().preferences).toEqual(store.getState().preferences)
  })

  it('人机完局保留配置，终局悔棋恢复轮次并清除刚撤回的完局', () => {
    const storage = memory()
    const store = createCheckersStore(storage)
    store.getState().startNew(ai)
    const coral = legalMoves(currentGame(store)).find((move) => move.kind === 'step')
    if (!coral) throw new Error('珊瑚应能走一步')
    expect(store.getState().confirmComputer(coral, store.getState().version)).toBe(true)
    const jade = legalMoves(currentGame(store)).find((move) => move.kind === 'step')
    if (!jade) throw new Error('翡翠应能走一步')
    const coralBack = { ...coral, from: coral.to, to: coral.from }
    const jadeBack = { ...jade, from: jade.to, to: jade.from }
    expect(store.getState().confirm(jade)).toBe(true)
    expect(store.getState().confirmComputer(coralBack, store.getState().version)).toBe(true)
    expect(store.getState().confirm(jadeBack)).toBe(true)
    expect(store.getState().confirmComputer(coral, store.getState().version)).toBe(true)
    expect(store.getState().confirm(jade)).toBe(true)
    expect(store.getState().confirmComputer(coralBack, store.getState().version)).toBe(true)
    const beforeFinalPlay = currentGame(store)
    expect(store.getState().confirm(jadeBack)).toBe(true)
    expect(currentGame(store).reason).toBe('repetition')

    const restored = createCheckersStore(storage)
    expect(restored.getState().lastFinished?.config).toEqual(ai)
    expect(restored.getState().endedAt).not.toBeNull()
    restored.getState().undo()
    expect(currentGame(restored)).toEqual(beforeFinalPlay)
    expect(restored.getState().endedAt).toBeNull()
    expect(restored.getState().lastFinished).toBeNull()
  })
})
