import { create } from 'zustand'
import { isXiangqiComputerTurn, XIANGQI_LOCAL_MATCH, type XiangqiMatchConfig, type XiangqiMatchPreferences } from '@/xiangqi/match'
import { applyMove, createGame, replay } from '@/xiangqi/rules'
import { browserStorage, loadMatch, loadMatchPreferences, saveMatch, saveMatchPreferences, type StorageIssue, type StoredGame, type XiangqiStorage } from '@/xiangqi/storage'
import type { Move, XiangqiState } from '@/xiangqi/types'

type XiangqiStore = {
  game: XiangqiState | null
  config: XiangqiMatchConfig
  preferences: XiangqiMatchPreferences
  version: number
  canUndo: boolean
  startedAt: number | null
  endedAt: number | null
  lastFinished: StoredGame | null
  issue: StorageIssue
  startNew: (config?: XiangqiMatchConfig) => void
  restart: () => void
  rematch: () => void
  confirm: (move: Move) => boolean
  confirmComputer: (move: unknown, version: number) => boolean
  undo: () => void
}

type Snapshot = Pick<XiangqiStore, 'game' | 'config' | 'startedAt' | 'endedAt' | 'lastFinished'>

function moveLog(game: XiangqiState): Move[] {
  return game.moves.map(({ from, to }) => ({ from, to }))
}

function undoIndex(game: XiangqiState, config: XiangqiMatchConfig): number {
  return config.mode === 'pvp' ? game.moves.length - 1 : game.moves.findLastIndex((move) => move.side === config.human)
}

export function createXiangqiStore(storage: XiangqiStorage | null | undefined = browserStorage()) {
  const loaded = loadMatch(storage)
  const game = loaded.current ? replay(loaded.current.moves) : null
  const config = loaded.current?.config ?? XIANGQI_LOCAL_MATCH
  return create<XiangqiStore>((set, get) => {
    function persist(next: Snapshot, preferences = get().preferences) {
      const current = next.game ? {
        config: next.config,
        moves: moveLog(next.game),
        startedAt: next.startedAt,
        endedAt: next.endedAt,
      } : null
      const issue = saveMatch(storage, { current, lastFinished: next.lastFinished })
      set({
        ...next,
        preferences,
        version: get().version + 1,
        canUndo: next.game !== null && undoIndex(next.game, next.config) >= 0,
        issue,
      })
    }

    function open(config: XiangqiMatchConfig, preferences = get().preferences): void {
      persist({ game: createGame(), config, startedAt: null, endedAt: null, lastFinished: get().lastFinished }, preferences)
    }

    function restart(): void {
      open(get().config)
    }

    function commit(game: XiangqiState, move: unknown): boolean {
      const applied = applyMove(game, move)
      if (!applied.ok) return false

      const current = get()
      const now = Date.now()
      const startedAt = current.startedAt ?? now
      const endedAt = applied.state.status === 'playing' ? null : now
      const lastFinished = endedAt === null ? current.lastFinished : {
        config: current.config,
        moves: moveLog(applied.state),
        startedAt,
        endedAt,
      }
      persist({ game: applied.state, config: current.config, startedAt, endedAt, lastFinished })
      return true
    }

    return {
      game,
      config,
      preferences: loadMatchPreferences(storage),
      version: 0,
      canUndo: game !== null && undoIndex(game, config) >= 0,
      startedAt: loaded.current?.startedAt ?? null,
      endedAt: loaded.current?.endedAt ?? null,
      lastFinished: loaded.lastFinished,
      issue: loaded.issue,
      startNew: (config) => {
        if (!config) {
          open(XIANGQI_LOCAL_MATCH)
          return
        }
        const preferences = config.mode === 'ai' ? { ...config } : { ...get().preferences, mode: config.mode }
        saveMatchPreferences(storage, preferences)
        open(config, preferences)
      },
      restart,
      rematch: restart,
      confirm: (move) => {
        const { game, config } = get()
        return game !== null && !isXiangqiComputerTurn(game, config) && commit(game, move)
      },
      confirmComputer: (move, version) => {
        const current = get()
        return current.version === version && current.game !== null
          && isXiangqiComputerTurn(current.game, current.config) && commit(current.game, move)
      },
      undo: () => {
        const { game, config, canUndo, startedAt, endedAt, lastFinished } = get()
        if (!game || !canUndo) return
        const moves = moveLog(game)
        const next = replay(moves.slice(0, undoIndex(game, config)))
        if (!next) return
        const sameFinished = endedAt !== null && lastFinished?.endedAt === endedAt && lastFinished.startedAt === startedAt
          && JSON.stringify(lastFinished.moves) === JSON.stringify(moves)
        persist({
          game: next,
          config,
          startedAt: next.moves.length === 0 ? null : startedAt,
          endedAt: null,
          lastFinished: sameFinished ? null : lastFinished,
        })
      },
    }
  })
}

export const useXiangqi = createXiangqiStore()
