import { create } from 'zustand'
import { browserStorage, type StorageIssue, type XiangqiStorage } from '@/xiangqi/storage'
import { needsConfirm, sanitizeConfirm, type ConfirmMode } from '@/utils/confirm'
import { motionReduced, useSystemReducedMotion } from '@/utils/motion'
import type { ReducedMotionSetting } from '@/stores/settings'

export const XIANGQI_SETTINGS_KEY = 'xiangqi:settings'
export type { ConfirmMode }
export { needsConfirm }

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

export function createXiangqiSettingsStore(storage: XiangqiStorage | null | undefined = browserStorage()) {
  const loaded = load(storage)
  return create<Settings>((set, get) => ({
    ...loaded,
    setSound: (sound) => set({ sound, issue: save(storage, { ...get(), sound }) }),
    setReducedMotion: (reducedMotion) => set({ reducedMotion, issue: save(storage, { ...get(), reducedMotion }) }),
    setConfirm: (confirm) => set({ confirm, issue: save(storage, { ...get(), confirm }) }),
  }))
}

export const useXiangqiSettings = createXiangqiSettingsStore()

export function useXiangqiReducedMotion(): boolean {
  const mode = useXiangqiSettings((state) => state.reducedMotion)
  return motionReduced(mode, useSystemReducedMotion())
}

function load(storage: XiangqiStorage | null | undefined): Pick<Settings, 'sound' | 'reducedMotion' | 'confirm' | 'issue'> {
  if (!storage) return { ...DEFAULTS, issue: storage === null ? 'unavailable' : null }
  try {
    const raw = storage.getItem(XIANGQI_SETTINGS_KEY)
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

function save(storage: XiangqiStorage | null | undefined, settings: Settings): StorageIssue {
  if (!storage) return storage === null ? 'unavailable' : null
  try {
    storage.setItem(XIANGQI_SETTINGS_KEY, JSON.stringify({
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
