import { create } from 'zustand'
import { persist, type PersistOptions, type PersistStorage } from 'zustand/middleware'
import { defaultMatchConfig } from '@/game/match'
import type { AiLevel, MatchConfig, Player } from '@/game/types'

export type ReducedMotionSetting = 'system' | 'on' | 'off'
export type BoardView = '2d' | '3d'
export type Presentation = 'standard' | 'playful' | 'simple'

export type SettingsData = {
  sound: boolean
  showCoordinates: boolean
  touchConfirm: boolean
  reducedMotion: ReducedMotionSetting
  boardView: BoardView
  presentation: Presentation
  showMoveNumbers: boolean
  lastMatchConfig: MatchConfig
}

type SettingsStore = SettingsData & {
  setSound: (sound: boolean) => void
  setShowCoordinates: (showCoordinates: boolean) => void
  setTouchConfirm: (touchConfirm: boolean) => void
  setReducedMotion: (reducedMotion: ReducedMotionSetting) => void
  setBoardView: (boardView: BoardView) => void
  setPresentation: (presentation: Presentation) => void
  setShowMoveNumbers: (showMoveNumbers: boolean) => void
  setLastMatchConfig: (lastMatchConfig: MatchConfig) => void
}

export function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(pointer: coarse)').matches
}

export function defaultSettings(): SettingsData {
  return {
    sound: true,
    showCoordinates: true,
    touchConfirm: detectCoarsePointer(),
    reducedMotion: 'system',
    boardView: '3d',
    presentation: 'standard',
    showMoveNumbers: false,
    lastMatchConfig: defaultMatchConfig(),
  }
}

function isLevel(value: unknown): value is AiLevel {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function isPlayer(value: unknown): value is Player {
  return value === 'black' || value === 'white'
}

export function sanitizeMatchConfig(value: unknown): MatchConfig {
  const fallback = defaultMatchConfig()
  if (!value || typeof value !== 'object') return fallback
  const data = value as Record<string, unknown>
  if (data.mode === 'pvp') return { mode: 'pvp' }
  if (data.mode !== 'ai') return fallback
  return {
    mode: 'ai',
    level: isLevel(data.level) ? data.level : 'medium',
    human: isPlayer(data.human) ? data.human : 'black',
  }
}

function isReducedMotion(value: unknown): value is ReducedMotionSetting {
  return value === 'system' || value === 'on' || value === 'off'
}

export function sanitizeSettings(value: unknown): SettingsData {
  const defaults = defaultSettings()
  if (!value || typeof value !== 'object') return defaults
  const data = value as Record<string, unknown>
  return {
    sound: typeof data.sound === 'boolean' ? data.sound : defaults.sound,
    showCoordinates:
      typeof data.showCoordinates === 'boolean' ? data.showCoordinates : defaults.showCoordinates,
    touchConfirm: typeof data.touchConfirm === 'boolean' ? data.touchConfirm : defaults.touchConfirm,
    reducedMotion: isReducedMotion(data.reducedMotion) ? data.reducedMotion : defaults.reducedMotion,
    boardView: data.boardView === '2d' || data.boardView === '3d' ? data.boardView : defaults.boardView,
    presentation:
      data.presentation === 'standard' || data.presentation === 'playful' || data.presentation === 'simple'
        ? data.presentation
        : defaults.presentation,
    showMoveNumbers:
      typeof data.showMoveNumbers === 'boolean' ? data.showMoveNumbers : defaults.showMoveNumbers,
    lastMatchConfig: sanitizeMatchConfig(data.lastMatchConfig),
  }
}

const memoryStorage = new Map<string, string>()

const storage = {
  getItem: (name: string) => {
    try {
      return memoryStorage.get(name) ?? globalThis.localStorage?.getItem(name) ?? null
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    try {
      if (globalThis.localStorage) {
        globalThis.localStorage.setItem(name, value)
        memoryStorage.delete(name)
        return
      }
    } catch {
      // The current tab can still keep settings when browser storage is blocked.
    }
    memoryStorage.set(name, value)
  },
  removeItem: (name: string) => {
    memoryStorage.delete(name)
    try {
      globalThis.localStorage?.removeItem(name)
    } catch {
      // Nothing else to remove when storage is blocked.
    }
  },
}

const persistedStorage: PersistStorage<SettingsData> = {
  getItem: (name) => {
    try {
      const value = storage.getItem(name)
      return value ? (JSON.parse(value) as { state: SettingsData; version?: number }) : null
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    storage.setItem(name, JSON.stringify(value))
  },
  removeItem: (name) => storage.removeItem(name),
}

const persistOptions: PersistOptions<SettingsStore, SettingsData> = {
  name: 'five-in-a-row:settings',
  version: 1,
  storage: persistedStorage,
  partialize: (state) => ({
    sound: state.sound,
    showCoordinates: state.showCoordinates,
    touchConfirm: state.touchConfirm,
    reducedMotion: state.reducedMotion,
    boardView: state.boardView,
    presentation: state.presentation,
    showMoveNumbers: state.showMoveNumbers,
    lastMatchConfig: state.lastMatchConfig,
  }),
  merge: (persisted, current) => ({
    ...current,
    ...sanitizeSettings(persisted),
  }),
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings(),
      setSound: (sound) => set({ sound }),
      setShowCoordinates: (showCoordinates) => set({ showCoordinates }),
      setTouchConfirm: (touchConfirm) => set({ touchConfirm }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setBoardView: (boardView) => set({ boardView }),
      setPresentation: (presentation) => set({ presentation }),
      setShowMoveNumbers: (showMoveNumbers) => set({ showMoveNumbers }),
      setLastMatchConfig: (lastMatchConfig) => set({ lastMatchConfig }),
    }),
    persistOptions,
  ),
)
