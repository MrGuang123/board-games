import { create } from 'zustand'
import { createInitialState } from '@/game/board'
import { canUndoMatch } from '@/game/match'
import {
  browserMatchStorage,
  loadMatch,
  saveMatch,
  type FinishedMatch,
  type MatchStorage,
  type MatchStorageIssue,
} from '@/game/matchStorage'
import { placeStone, undoMove, undoRound } from '@/game/rules'
import type { GameState, MatchConfig, PlaceResult, Point } from '@/game/types'

export type GameStore = GameState & {
  config: MatchConfig
  version: number
  startedAt: number | null
  endedAt: number | null
  restartCount: number
  hasActiveMatch: boolean
  lastFinished: FinishedMatch | null
  storageIssue: MatchStorageIssue
  place: (point: Point) => PlaceResult
  undo: () => void
  restart: () => void
  start: (config: MatchConfig) => void
}

const initialConfig: MatchConfig = { mode: 'pvp' }

export function readGameState(state: GameStore): GameState {
  return {
    board: state.board,
    moves: state.moves,
    currentPlayer: state.currentPlayer,
    status: state.status,
    winner: state.winner,
    winLines: state.winLines,
  }
}

type MatchUpdate = Partial<Pick<GameStore, 'config' | 'startedAt' | 'endedAt' | 'restartCount' | 'lastFinished'>>

export function createGameStore(storage: MatchStorage | null | undefined = browserMatchStorage()) {
  const restored = loadMatch(storage)
  return create<GameStore>((set, get) => {
    function commit(game: GameState, update: MatchUpdate) {
      const version = get().version + 1
      const { config, startedAt, endedAt, lastFinished } = { ...get(), ...update }
      const storageIssue = saveMatch(storage, {
        current: { game, config, startedAt, endedAt },
        lastFinished,
      })
      set({ ...game, ...update, version, storageIssue, hasActiveMatch: true })
    }

    function start(config: MatchConfig) {
      commit(createInitialState(), {
        config,
        startedAt: null,
        endedAt: null,
        restartCount: get().restartCount + 1,
      })
    }

    return {
      ...(restored.current?.game ?? createInitialState()),
      config: restored.current?.config ?? initialConfig,
      startedAt: restored.current?.startedAt ?? null,
      endedAt: restored.current?.endedAt ?? null,
      lastFinished: restored.lastFinished,
      hasActiveMatch: restored.current !== null,
      storageIssue: restored.issue,
      version: 0,
      restartCount: 0,
      place: (point) => {
        const current = get()
        const placed = placeStone(readGameState(current), point)
        if (!placed.ok) return placed
        const now = Date.now()
        const startedAt = current.startedAt ?? now
        const endedAt = placed.state.status === 'playing' ? null : now
        const lastFinished = endedAt === null
          ? current.lastFinished
          : { game: placed.state, config: current.config, startedAt, endedAt }
        commit(placed.state, { startedAt, endedAt, lastFinished })
        return placed
      },
      undo: () => {
        const current = get()
        const base = readGameState(current)
        if (!canUndoMatch(base, current.config)) return
        const next = current.config.mode === 'ai' ? undoRound(base, current.config.human) : undoMove(base)
        commit(next, {
          startedAt: next.moves.length === 0 ? null : current.startedAt,
          endedAt: null,
          lastFinished: current.status === 'playing' ? current.lastFinished : null,
        })
      },
      restart: () => start(get().config),
      start,
    }
  })
}

export const useGame = createGameStore()
