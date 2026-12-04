import { cn } from '@/utils/format'

type Variant = 'primary' | 'secondary' | 'ghost'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-accent text-ink hover:bg-accent-hover',
  secondary: 'border border-panel-line bg-white/5 text-body hover:bg-white/10',
  ghost: 'text-body hover:bg-white/8',
}

export function buttonClass(variant: Variant = 'secondary', className?: string) {
  return cn(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition duration-150',
    'active:enabled:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
    VARIANT[variant],
    className,
  )
}
