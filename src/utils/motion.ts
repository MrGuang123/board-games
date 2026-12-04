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

export function motionReduced(mode: ReducedMotionSetting, system: boolean) {
  return mode === 'on' || (mode === 'system' && system)
}

export function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToSystemMotion, readSystemMotion, () => false)
}

export function prefersReducedMotion(): boolean {
  return motionReduced(useSettings.getState().reducedMotion, readSystemMotion())
}

export function useReducedMotion(): boolean {
  const mode = useSettings((state) => state.reducedMotion)
  const system = useSystemReducedMotion()
  return motionReduced(mode, system)
}
