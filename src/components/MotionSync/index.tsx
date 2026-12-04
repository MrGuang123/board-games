import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useReducedMotion } from '@/utils/motion'

function gomokuPage(pathname: string) {
  return pathname === '/gomoku'
    || pathname === '/play'
    || pathname === '/review'
    || pathname === '/learn'
    || pathname.startsWith('/learn/')
}

export function MotionSync() {
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const active = gomokuPage(pathname)
  useEffect(() => {
    const root = document.documentElement
    if (!active) {
      delete root.dataset.motion
      return
    }
    root.dataset.motion = reduced ? 'reduce' : 'full'
    return () => {
      delete root.dataset.motion
    }
  }, [active, reduced])
  return null
}
