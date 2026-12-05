import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'

export function MatchEntryActions({
  inProgress,
  playTo,
  learnTo,
  learnLabel,
  onNewMatch,
  onResume,
}: {
  inProgress: boolean
  playTo: string
  learnTo: string
  learnLabel: string
  onNewMatch: () => void
  onResume?: () => void
}) {
  return (
    <div className="game-entry__actions">
      {inProgress ? (
        <Link to={playTo} className={buttonClass('primary')} onClick={onResume}>继续对局</Link>
      ) : (
        <Button variant="primary" onClick={onNewMatch}>开始对局</Button>
      )}
      <Link to={learnTo} className={buttonClass('secondary')}>{learnLabel}</Link>
      {inProgress ? <button type="button" className={buttonClass('ghost')} onClick={onNewMatch}>另开一局</button> : null}
    </div>
  )
}
