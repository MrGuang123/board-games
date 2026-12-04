import type { AiLevel } from '@/game/types'

export const AI_TIMEOUT_MS = 3_000
export const AI_HARD_BUDGET_MS = 1_500

export function minThinkMs(level: AiLevel, reduced: boolean, random: () => number = Math.random): number {
  if (reduced) return 300
  if (level === 'hard') return 700
  const span = level === 'easy' ? [500, 900] : [600, 1000]
  return span[0] + Math.floor(random() * (span[1] - span[0] + 1))
}
