import { useEffect } from 'react'
import { useReducedMotion } from '@/utils/motion'

export function MotionSync() {
  const reduced = useReducedMotion()
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : 'full'
  }, [reduced])
  return null
}
