import { create } from 'zustand'
import type { Point } from '@/game/types'

export type CameraMode = 'default' | 'top'
export type DialogId = 'result' | 'confirmRestart' | 'settings' | 'rules' | 'newGame'

export type Rejection = {
  point: Point
  at: number
}

type UiState = {
  hoverPoint: Point | null
  pendingPoint: Point | null
  cameraMode: CameraMode
  cameraNonce: number
  activeDialog: DialogId | null
  isClearing: boolean
  rejected: Rejection | null
  statusFlashAt: number | null
  resultDismissed: boolean
  winStartedAt: number | null
  winSkipped: boolean
  setHoverPoint: (point: Point | null) => void
  setPendingPoint: (point: Point | null) => void
  requestCamera: (mode: CameraMode) => void
  openDialog: (dialog: DialogId) => void
  closeDialog: () => void
  setClearing: (value: boolean) => void
  rejectPoint: (point: Point) => void
  flashStatus: () => void
  dismissResult: () => void
  beginWin: (at: number) => void
  skipWin: () => void
  resetWin: () => void
}

export const useUi = create<UiState>((set, get) => ({
  hoverPoint: null,
  pendingPoint: null,
  cameraMode: 'default',
  cameraNonce: 0,
  activeDialog: null,
  isClearing: false,
  rejected: null,
  statusFlashAt: null,
  resultDismissed: false,
  winStartedAt: null,
  winSkipped: false,
  setHoverPoint: (hoverPoint) => set({ hoverPoint }),
  setPendingPoint: (pendingPoint) => set({ pendingPoint }),
  requestCamera: (cameraMode) => set({ cameraMode, cameraNonce: get().cameraNonce + 1 }),
  openDialog: (activeDialog) => set({ activeDialog }),
  closeDialog: () => set({ activeDialog: null }),
  setClearing: (isClearing) => set({ isClearing }),
  rejectPoint: (point) => set({ rejected: { point, at: performance.now() } }),
  flashStatus: () => set({ statusFlashAt: performance.now() }),
  dismissResult: () => set({ activeDialog: null, resultDismissed: true }),
  beginWin: (winStartedAt) => {
    if (get().winSkipped || get().resultDismissed) return
    set({ winStartedAt, winSkipped: false })
  },
  skipWin: () => set({ winSkipped: true, winStartedAt: get().winStartedAt ?? performance.now() - 10_000 }),
  resetWin: () => set({ winStartedAt: null, winSkipped: false, resultDismissed: false }),
}))
