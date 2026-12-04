import type { AiLevel } from '@/game/types'

export const LEVELS = {
  easy: {
    defense: 0.6,
    missRate: 0.2,
    topRandom: 5,
  },
  medium: {
    defense: 1,
    closeRatio: 0.95,
  },
  hard: {
    defense: 1,
    width: 12,
    budgetMs: 1500,
    vcfSteps: 10,
    closeRatio: 0.95,
    attackWeight: 1.2,
  },
} as const

export function levelOf(level: AiLevel) {
  return LEVELS[level]
}
