const DRAG_THRESHOLD = 6

type PointerContact = Pick<PointerEvent, 'pointerId' | 'pointerType' | 'clientX' | 'clientY' | 'button'>

export function createBoardGesture() {
  const active = new Set<number>()
  let start: PointerContact | null = null
  let released: PointerContact | null = null

  function moved(event: PointerContact) {
    return start && start.pointerId === event.pointerId &&
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > DRAG_THRESHOLD
  }

  return {
    down(event: PointerContact) {
      released = null
      if (event.button !== 0) return false
      active.add(event.pointerId)
      start = active.size === 1 ? event : null
      return active.size > 1
    },
    move(event: PointerContact) {
      if (!moved(event)) return false
      start = null
      return true
    },
    up(event: PointerContact) {
      const dragged = moved(event)
      released = event.button === 0 && start?.pointerId === event.pointerId && !dragged ? start : null
      active.delete(event.pointerId)
      if (active.size === 0) start = null
      return Boolean(dragged)
    },
    take(pointerId: number) {
      if (released?.pointerId !== pointerId) return null
      const pointerType = released.pointerType
      released = null
      return pointerType
    },
    cancel() {
      active.clear()
      start = null
      released = null
    },
  }
}
