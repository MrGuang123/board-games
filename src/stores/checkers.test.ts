import { describe, expect, it } from 'vitest'
import { legalMoves } from '@/checkers/rules'
import { createCheckersStore } from '@/stores/checkers'
import type { CheckersStorage } from '@/checkers/storage'

function memory(): CheckersStorage {
  const records = new Map<string, string>()
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
  }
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
