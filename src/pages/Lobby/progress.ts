export type CardProgress = {
  playing: boolean
  lessonId: string | null
  completed: number
}

export function readOtherGames(): { checkers: CardProgress, xiangqi: CardProgress } {
  return {
    checkers: readGame('chinese-checkers:match', 'chinese-checkers:learn', 'events'),
    xiangqi: readGame('xiangqi:match', 'xiangqi:learn', 'moves'),
  }
}

function readGame(matchKey: string, learnKey: string, movesKey: 'events' | 'moves'): CardProgress {
  const match = readJson(matchKey)
  const learn = readJson(learnKey)
  return {
    playing: inProgress(match, movesKey),
    lessonId: text(object(object(learn)?.cursor)?.lessonId),
    completed: stringList(object(learn)?.completedLessonIds).length,
  }
}

function inProgress(data: unknown, movesKey: 'events' | 'moves'): boolean {
  const current = object(object(data)?.current)
  if (!current || current.endedAt != null) return false
  const moves = current[movesKey]
  if (!Array.isArray(moves) || moves.length === 0) return false
  if (movesKey === 'moves') return true
  return moves.some((event) => object(event)?.type === 'play')
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) as unknown : null
  } catch {
    return null
  }
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}
