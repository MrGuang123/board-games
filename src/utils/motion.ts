import { useSyncExternalStore } from 'react'
import { useSettings, type ReducedMotionSetting } from '@/stores/settings'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const listeners = new Set<() => void>()
let reducedMotionQuery: MediaQueryList | undefined

function mediaQuery() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
  reducedMotionQuery ??= window.matchMedia(REDUCED_MOTION_QUERY)
  return reducedMotionQuery
}

function readSystemMotion() {
  return mediaQuery()?.matches ?? false
}

function emitMotionChange() {
  for (const listener of listeners) listener()
}

function subscribeToSystemMotion(listener: () => void) {
  const query = mediaQuery()
  if (listeners.size === 0) query?.addEventListener('change', emitMotionChange)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) query?.removeEventListener('change', emitMotionChange)
  }
}

function resolveMotion(mode: ReducedMotionSetting, system: boolean) {
  return mode === 'on' || (mode === 'system' && system)
}

export function prefersReducedMotion(): boolean {
  return resolveMotion(useSettings.getState().reducedMotion, readSystemMotion())
}

export function useReducedMotion(): boolean {
  const mode = useSettings((state) => state.reducedMotion)
  const system = useSyncExternalStore(subscribeToSystemMotion, readSystemMotion, () => false)
  return resolveMotion(mode, system)
}
