import { create } from 'zustand'
import { browserStorage, type CheckersStorage, type StorageIssue } from '@/checkers/storage'
import { sanitizeConfirm, type ConfirmMode } from '@/utils/confirm'
import { motionReduced, useSystemReducedMotion } from '@/utils/motion'
import type { ReducedMotionSetting } from '@/stores/settings'

export const CHECKERS_SETTINGS_KEY = 'chinese-checkers:settings'

type Settings = {
  sound: boolean
  reducedMotion: ReducedMotionSetting
  confirm: ConfirmMode
  issue: StorageIssue
  setSound: (sound: boolean) => void
  setReducedMotion: (reducedMotion: ReducedMotionSetting) => void
  setConfirm: (confirm: ConfirmMode) => void
}

const DEFAULTS = { sound: true, reducedMotion: 'system' as const, confirm: 'touch' as const }

export function createCheckersSettingsStore(storage: CheckersStorage | null | undefined = browserStorage()) {
  const loaded = load(storage)
  return create<Settings>((set, get) => ({
    ...loaded,
    setSound: (sound) => set({ sound, issue: save(storage, { ...get(), sound }) }),
    setReducedMotion: (reducedMotion) => set({ reducedMotion, issue: save(storage, { ...get(), reducedMotion }) }),
    setConfirm: (confirm) => set({ confirm, issue: save(storage, { ...get(), confirm }) }),
  }))
}

export const useCheckersSettings = createCheckersSettingsStore()

export function useCheckersReducedMotion(): boolean {
  const mode = useCheckersSettings((state) => state.reducedMotion)
  return motionReduced(mode, useSystemReducedMotion())
}

function load(storage: CheckersStorage | null | undefined): Pick<Settings, 'sound' | 'reducedMotion' | 'confirm' | 'issue'> {
  if (!storage) return { ...DEFAULTS, issue: storage === null ? 'unavailable' : null }
  try {
    const raw = storage.getItem(CHECKERS_SETTINGS_KEY)
    if (!raw) return { ...DEFAULTS, issue: null }
    const data = JSON.parse(raw) as { version?: number, sound?: unknown, reducedMotion?: unknown, confirm?: unknown }
    if (data.version !== 1) return { ...DEFAULTS, issue: 'invalid' }
    const reducedMotion = data.reducedMotion
    return {
      sound: data.sound !== false,
      reducedMotion: reducedMotion === 'on' || reducedMotion === 'off' || reducedMotion === 'system' ? reducedMotion : 'system',
      confirm: sanitizeConfirm(data.confirm),
      issue: null,
    }
  } catch {
    return { ...DEFAULTS, issue: 'invalid' }
  }
}

function save(storage: CheckersStorage | null | undefined, settings: Settings): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(CHECKERS_SETTINGS_KEY, JSON.stringify({
      version: 1,
      sound: settings.sound,
      reducedMotion: settings.reducedMotion,
      confirm: settings.confirm,
    }))
    return null
  } catch {
    return 'unavailable'
  }
}
