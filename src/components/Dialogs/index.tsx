import { ConfirmDialog } from '@/components/ConfirmDialog'
import { NewGameDialog } from '@/components/NewGameDialog'
import { ResultDialog } from '@/components/ResultDialog'
import { RulesDialog } from '@/components/RulesDialog'
import { SettingsPanel } from '@/components/SettingsPanel'

export function Dialogs() {
  return (
    <>
      <ResultDialog />
      <ConfirmDialog />
      <NewGameDialog />
      <SettingsPanel />
      <RulesDialog />
    </>
  )
}
