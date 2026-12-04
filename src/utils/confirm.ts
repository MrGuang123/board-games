export type ConfirmMode = 'touch' | 'always' | 'off'

export const CONFIRM_OPTIONS: { value: ConfirmMode, label: string }[] = [
  { value: 'touch', label: '触屏确认' },
  { value: 'always', label: '都要确认' },
  { value: 'off', label: '点一下就走' },
]

export function needsConfirm(mode: ConfirmMode, pointerType: string): boolean {
  if (mode === 'always') return true
  if (mode === 'off') return false
  return pointerType === 'touch'
}

export function sanitizeConfirm(value: unknown, legacyTouch?: unknown): ConfirmMode {
  if (value === 'touch' || value === 'always' || value === 'off') return value
  if (legacyTouch === false) return 'off'
  if (legacyTouch === true) return 'touch'
  return 'touch'
}
