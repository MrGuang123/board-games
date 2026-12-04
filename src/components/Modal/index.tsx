import { useEffect, useId, useRef, type ReactNode } from 'react'

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  layout?: 'center' | 'result'
  media?: ReactNode
  children: ReactNode
}

export function Modal({ open, title, onClose, layout = 'center', media, children }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const restore = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const node = panel.current
    const focusables = () => Array.from(node?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    focusables()[0]?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !node) return
      const items = focusables()
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      restore?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="modal-overlay" data-layout={layout} onMouseDown={() => onCloseRef.current()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="modal-panel"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {media}
        <h2 id={titleId} className="font-serif text-3xl text-title">
          {title}
        </h2>
        <div className="mt-3 text-sm leading-6 text-body">{children}</div>
      </div>
    </div>
  )
}
