export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function joinSentences(parts: Array<string | null | undefined>): string {
  return parts.filter((part): part is string => Boolean(part)).reduce((line, part) => {
    if (!line) return part
    return /[。！？]$/.test(line) ? `${line}${part}` : `${line}。${part}`
  }, '')
}
