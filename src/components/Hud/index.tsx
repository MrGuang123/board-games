import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon, HelpIcon, LearnIcon, MenuIcon, NewGameIcon, SettingsIcon } from '@/components/Icon'
import { IconButton } from '@/components/IconButton'
import { matchStatus } from '@/components/matchText'
import { PlayerCard } from '@/components/PlayerCard'
import { Toolbar } from '@/components/Toolbar'
import { useGame } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { cn } from '@/utils/format'

export function Hud({ visible }: { visible: boolean }) {
  const navigate = useNavigate()
  const status = useGame((state) => state.status)
  const winner = useGame((state) => state.winner)
  const current = useGame((state) => state.currentPlayer)
  const config = useGame((state) => state.config)
  const flashAt = useUi((state) => state.statusFlashAt)
  const text = matchStatus(status, winner, current, config)

  return (
    <div className={cn('hud-shell transition-opacity duration-300', visible ? 'opacity-100' : 'opacity-0')}>
      <div className="hud-cluster">
        <div className="pointer-events-auto">
          <IconButton label="返回首页" onClick={() => navigate('/')}>
            <BackIcon />
          </IconButton>
        </div>
        <div className="hud-match pointer-events-auto">
          <PlayerCard player="black" />
          <p
            role="status"
            aria-live="polite"
            className={cn(
              'status-swap min-w-16 text-center text-sm text-title sm:min-w-24 sm:text-base',
              flashAt ? 'status-flash' : false,
            )}
          >
            <span key={`${text}-${flashAt ?? 0}`}>{text}</span>
          </p>
          <PlayerCard player="white" />
        </div>
        <div className="pointer-events-auto flex items-start justify-end gap-2">
          <div className="hidden gap-2 sm:flex">
            <IconButton label="新对局" onClick={() => useUi.getState().openDialog('newGame')}>
              <NewGameIcon />
            </IconButton>
            <IconButton label="学棋" onClick={() => navigate('/learn')}>
              <LearnIcon />
            </IconButton>
            <IconButton label="玩法说明" onClick={() => useUi.getState().openDialog('rules')}>
              <HelpIcon />
            </IconButton>
            <IconButton label="设置" onClick={() => useUi.getState().openDialog('settings')}>
              <SettingsIcon />
            </IconButton>
          </div>
          <MobileMenu />
        </div>
      </div>
      <Toolbar />
    </div>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="relative sm:hidden">
      <IconButton label="菜单" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <MenuIcon />
      </IconButton>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-36 rounded-2xl border border-panel-line bg-ink/95 p-1 shadow-xl">
          <button
            type="button"
            className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-body hover:bg-white/5"
            onClick={() => {
              setOpen(false)
              useUi.getState().openDialog('newGame')
            }}
          >
            新对局
          </button>
          <button
            type="button"
            className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-body hover:bg-white/5"
            onClick={() => {
              setOpen(false)
              navigate('/learn')
            }}
          >
            学棋
          </button>
          <button
            type="button"
            className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-body hover:bg-white/5"
            onClick={() => {
              setOpen(false)
              useUi.getState().openDialog('rules')
            }}
          >
            玩法说明
          </button>
          <button
            type="button"
            className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-body hover:bg-white/5"
            onClick={() => {
              setOpen(false)
              useUi.getState().openDialog('settings')
            }}
          >
            设置
          </button>
        </div>
      ) : null}
    </div>
  )
}
