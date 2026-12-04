import { create } from 'zustand'
import { applyMove, createGame, replay, undoLast } from '@/xiangqi/rules'
import { browserStorage, loadMatch, saveMatch, type StorageIssue, type StoredGame, type XiangqiStorage } from '@/xiangqi/storage'
import type { Move, XiangqiState } from '@/xiangqi/types'

type XiangqiStore = {
  game: XiangqiState | null
  startedAt: number | null
  endedAt: number | null
  lastFinished: StoredGame | null
  issue: StorageIssue
  startNew: () => void
  confirm: (move: Move) => boolean
  undo: () => void
}

function restore(stored: StoredGame | null): XiangqiState | null {
  if (!stored) return null
  return replay(stored.moves)
}

export function createXiangqiStore(storage: XiangqiStorage | null | undefined = browserStorage()) {
  const loaded = loadMatch(storage)
  return create<XiangqiStore>((set, get) => {
    function persist(next: Pick<XiangqiStore, 'game' | 'startedAt' | 'endedAt' | 'lastFinished'>) {
      const current = next.game ? {
        moves: next.game.moves.map(({ from, to }) => ({ from, to })),
        startedAt: next.startedAt,
        endedAt: next.endedAt,
      } : null
      set({ ...next, issue: saveMatch(storage, { current, lastFinished: next.lastFinished }) })
    }

    return {
      game: restore(loaded.current),
      startedAt: loaded.current?.startedAt ?? null,
      endedAt: loaded.current?.endedAt ?? null,
      lastFinished: loaded.lastFinished,
      issue: loaded.issue,
      startNew: () => persist({ game: createGame(), startedAt: null, endedAt: null, lastFinished: get().lastFinished }),
      confirm: (move) => {
        const current = get().game
        if (!current) return false
        const applied = applyMove(current, move)
        if (!applied.ok) return false
        const startedAt = get().startedAt ?? Date.now()
        const ended = applied.state.status !== 'playing'
        const endedAt = ended ? Date.now() : null
        const lastFinished = ended
          ? { moves: applied.state.moves.map(({ from, to }) => ({ from, to })), startedAt, endedAt }
          : get().lastFinished
        persist({ game: applied.state, startedAt, endedAt, lastFinished })
        return true
      },
      undo: () => {
        const current = get().game
        if (!current) return
        const finished = get().lastFinished
        const sameFinished = Boolean(finished && JSON.stringify(finished.moves) === JSON.stringify(current.moves.map(({ from, to }) => ({ from, to }))))
        const next = undoLast(current)
        persist({
          game: next,
          startedAt: next.moves.length === 0 ? null : get().startedAt,
          endedAt: null,
          lastFinished: sameFinished ? null : finished,
        })
      },
    }
  })
}

export const useXiangqi = createXiangqiStore()
