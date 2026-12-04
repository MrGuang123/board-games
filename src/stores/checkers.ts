import { create } from 'zustand'
import { browserStorage, loadMatch, saveMatch, type CheckersStorage, type StoredGame, type StorageIssue } from '@/checkers/storage'
import { applyMove, createGame, opponent, replayFrom, undoToPreviousPlay } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

type CheckersStore = {
  game: CheckersState | null
  startedAt: number | null
  endedAt: number | null
  lastFinished: StoredGame | null
  issue: StorageIssue
  startNew: () => void
  restart: () => void
  rematch: () => void
  confirm: (move: Move) => boolean
  undo: () => void
}

function restore(stored: StoredGame | null): CheckersState | null {
  if (!stored) return null
  return replayFrom(createGame(stored.first), stored.events)
}

export function createCheckersStore(storage: CheckersStorage | null | undefined = browserStorage()) {
  const loaded = loadMatch(storage)
  return create<CheckersStore>((set, get) => {
    function persist(next: Pick<CheckersStore, 'game' | 'startedAt' | 'endedAt' | 'lastFinished'>) {
      const current = next.game ? {
        first: next.game.first,
        events: next.game.events,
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
      startNew: () => persist({ game: createGame('coral'), startedAt: null, endedAt: null, lastFinished: get().lastFinished }),
      restart: () => {
        const current = get().game
        persist({ game: createGame(current?.first ?? 'coral'), startedAt: null, endedAt: null, lastFinished: get().lastFinished })
      },
      rematch: () => {
        const current = get().game
        const first: Side = current ? opponent(current.first) : 'coral'
        persist({ game: createGame(first), startedAt: null, endedAt: null, lastFinished: get().lastFinished })
      },
      confirm: (move) => {
        const current = get().game
        if (!current) return false
        const applied = applyMove(current, move)
        if (!applied.ok) return false
        const startedAt = get().startedAt ?? Date.now()
        const ended = applied.state.status !== 'playing'
        const endedAt = ended ? Date.now() : null
        const lastFinished = ended
          ? { first: applied.state.first, events: applied.state.events, startedAt, endedAt: endedAt ?? startedAt }
          : get().lastFinished
        persist({ game: applied.state, startedAt, endedAt, lastFinished })
        return true
      },
      undo: () => {
        const current = get().game
        if (!current) return
        const finished = get().lastFinished
        const sameFinished = Boolean(finished
          && finished.first === current.first
          && JSON.stringify(finished.events) === JSON.stringify(current.events))
        const next = undoToPreviousPlay(createGame(current.first), current)
        persist({
          game: next,
          startedAt: next.events.length === 0 ? null : get().startedAt,
          endedAt: null,
          lastFinished: sameFinished ? null : finished,
        })
      },
    }
  })
}

export const useCheckers = createCheckersStore()
