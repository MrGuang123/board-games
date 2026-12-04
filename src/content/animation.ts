export const ANIM = {
  introBoard: 600,
  introCamera: 1200,
  hudDelay: 300,
  drop: 280,
  dropReduced: 120,
  squash: 80,
  rebound: 140,
  ripple: 260,
  hoverMove: 80,
  hoverBreath: 1600,
  marker: 200,
  shake: 240,
  undo: 250,
  undoReduced: 150,
  clearPiece: 300,
  clearMax: 900,
  clearGapBudget: 600,
  clearGapCap: 8,
  clearReduced: 150,
  winStep: 70,
  winLift: 280,
  winRibbonStart: 160,
  winRibbonEnd: 680,
  winCameraStart: 280,
  winCameraEnd: 920,
  winParticlesStart: 480,
  winParticlesEnd: 1180,
  winFade: 150,
  camera: 600,
  cameraReduced: 200,
  button: 150,
  modalOverlay: 200,
  modalPanel: 250,
  playerCard: 300,
  statusText: 150,
  dropHeight: 2.5,
  undoLift: 0.6,
  winLiftHeight: 0.12,
  hoverOpacity: [0.35, 0.55] as const,
} as const

export function clearSchedule(count: number, reduced: boolean): { gap: number; duration: number } {
  if (count <= 0) return { gap: 0, duration: 0 }
  if (reduced) return { gap: 0, duration: ANIM.clearReduced }
  const gap = Math.min(ANIM.clearGapCap, ANIM.clearGapBudget / count)
  const duration = Math.min(ANIM.clearMax, ANIM.clearPiece + Math.max(0, count - 1) * gap)
  return { gap, duration }
}
