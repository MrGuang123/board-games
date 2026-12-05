import { create } from 'zustand'
import { CHECKERS_LOCAL_MATCH, isCheckersComputerTurn, type CheckersMatchConfig, type CheckersMatchPreferences } from '@/checkers/match'
import { browserStorage, loadMatch, loadMatchPreferences, saveMatch, saveMatchPreferences, type CheckersStorage, type StoredGame, type StorageIssue } from '@/checkers/storage'
import { applyMove, createGame, opponent, replayFrom } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

type CheckersStore = {
  game: CheckersState | null
  config: CheckersMatchConfig
  preferences: CheckersMatchPreferences
  version: number
  canUndo: boolean
  startedAt: number | null
  endedAt: number | null
  lastFinished: StoredGame | null
  issue: StorageIssue
  startNew: (config?: CheckersMatchConfig) => void
  restart: () => void
  rematch: () => void
  confirm: (move: Move) => boolean
  confirmComputer: (move: unknown, version: number) => boolean
  undo: () => void
}

type Snapshot = Pick<CheckersStore, 'game' | 'config' | 'startedAt' | 'endedAt' | 'lastFinished'>

function restore(stored: StoredGame | null): CheckersState | null {
  if (!stored) return null
  return replayFrom(createGame(stored.first), stored.events)
}

function undoIndex(game: CheckersState, config: CheckersMatchConfig): number {
  return game.events.findLastIndex((event) => event.type === 'play' && (config.mode === 'pvp' || event.side === config.human))
}

export function createCheckersStore(storage: CheckersStorage | null | undefined = browserStorage()) {
  const loaded = loadMatch(storage)
  const restoredGame = restore(loaded.current)
  const restoredConfig = loaded.current?.config ?? CHECKERS_LOCAL_MATCH
  return create<CheckersStore>((set, get) => {
    function persist(next: Snapshot, preferences = get().preferences) {
      const current = next.game ? {
        config: next.config,
        first: next.game.first,
        events: next.game.events,
        startedAt: next.startedAt,
        endedAt: next.endedAt,
      } : null
      const issue = saveMatch(storage, { current, lastFinished: next.lastFinished })
      set({
        ...next,
        preferences,
        canUndo: next.game !== null && undoIndex(next.game, next.config) >= 0,
        version: get().version + 1,
        issue,
      })
    }

    function open(first: Side, config: CheckersMatchConfig, preferences = get().preferences) {
      persist({ game: createGame(first), config, startedAt: null, endedAt: null, lastFinished: get().lastFinished }, preferences)
    }

    function commit(game: CheckersState, move: unknown): boolean {
      const applied = applyMove(game, move)
      if (!applied.ok) return false
      const current = get()
      const now = Date.now()
      const startedAt = current.startedAt ?? now
      const endedAt = applied.state.status === 'playing' ? null : now
      const lastFinished = endedAt === null ? current.lastFinished : {
        config: current.config,
        first: applied.state.first,
        events: applied.state.events,
        startedAt,
        endedAt,
      }
      persist({ game: applied.state, config: current.config, startedAt, endedAt, lastFinished })
      return true
    }

    return {
      game: restoredGame,
      config: restoredConfig,
      preferences: loadMatchPreferences(storage),
      version: 0,
      canUndo: restoredGame !== null && undoIndex(restoredGame, restoredConfig) >= 0,
      startedAt: loaded.current?.startedAt ?? null,
      endedAt: loaded.current?.endedAt ?? null,
      lastFinished: loaded.lastFinished,
      issue: loaded.issue,
      startNew: (config) => {
        if (!config) {
          open('coral', CHECKERS_LOCAL_MATCH)
          return
        }
        const preferences = config.mode === 'ai' ? { ...config } : { ...get().preferences, mode: config.mode }
        saveMatchPreferences(storage, preferences)
        open('coral', config, preferences)
      },
      restart: () => {
        const { game, config } = get()
        open(game?.first ?? 'coral', config)
      },
      rematch: () => {
        const { game, config } = get()
        open(game ? opponent(game.first) : 'coral', config)
      },
      confirm: (move) => {
        const { game, config } = get()
        return game !== null && !isCheckersComputerTurn(game, config) && commit(game, move)
      },
      confirmComputer: (move, version) => {
        const current = get()
        return current.version === version && current.game !== null
          && isCheckersComputerTurn(current.game, current.config) && commit(current.game, move)
      },
      undo: () => {
        const { game, config, canUndo, lastFinished, startedAt, endedAt } = get()
        if (!game || !canUndo) return
        const next = replayFrom(createGame(game.first), game.events.slice(0, undoIndex(game, config)))
        if (!next) return
        const sameFinished = endedAt !== null && lastFinished?.endedAt === endedAt
          && lastFinished.startedAt === startedAt && lastFinished.first === game.first
          && JSON.stringify(lastFinished.events) === JSON.stringify(game.events)
        persist({
          game: next,
          config,
          startedAt: next.events.length === 0 ? null : startedAt,
          endedAt: null,
          lastFinished: sameFinished ? null : lastFinished,
        })
      },
    }
  })
}

export const useCheckers = createCheckersStore()
