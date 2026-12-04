import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'

export function WebGLFallback() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-ink px-6 text-center">
      <h1 className="font-serif text-3xl text-title">无法显示 3D 棋盘</h1>
      <p className="max-w-md leading-7 text-body">
        当前浏览器不支持 WebGL 2。请使用最新版 Chrome、Safari 或 Edge 打开。
      </p>
      <Link to="/gomoku" className={buttonClass('primary')}>
        返回五子棋
      </Link>
      <Link to="/" className={buttonClass()}>
        全部棋种
      </Link>
    </main>
  )
}
