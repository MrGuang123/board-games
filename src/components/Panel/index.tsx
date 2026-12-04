import type { ReactNode } from 'react'
import { cn } from '@/utils/format'

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl border border-panel-line bg-panel shadow-2xl backdrop-blur-md', className)}>
      {children}
    </div>
  )
}
