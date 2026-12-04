import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils/format'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  children: ReactNode
  pressed?: boolean
}

export function IconButton({ label, children, pressed, className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-full border border-panel-line bg-panel text-body backdrop-blur-md',
        'transition duration-150 hover:text-title active:enabled:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
        pressed && 'border-accent text-accent shadow-[0_0_18px_rgb(251_191_36_/_0.28)]',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
