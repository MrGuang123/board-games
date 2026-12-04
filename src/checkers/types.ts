export const CHECKERS_RULES_VERSION = 'star-v1'

export type Side = 'coral' | 'jade'
export type Region = 'center' | 'north' | 'northeast' | 'southeast' | 'south' | 'southwest' | 'northwest'
export type Occupants = Record<string, Side>

export type StepMove = { kind: 'step', from: string, to: string }
export type JumpMove = { kind: 'jump', from: string, path: string[] }
export type Move = StepMove | JumpMove

export type PlayEvent = { type: 'play', side: Side, move: Move }
export type PassEvent = { type: 'pass', side: Side }
export type CheckersEvent = PlayEvent | PassEvent

export type EndReason = 'camp' | 'double-pass' | 'repetition' | 'stall'
export type MatchStatus = 'playing' | 'won' | 'draw'

export type CheckersState = {
  rules: typeof CHECKERS_RULES_VERSION
  occupants: Occupants
  turn: Side
  first: Side
  status: MatchStatus
  winner: Side | null
  reason: EndReason | null
  events: CheckersEvent[]
  stall: number
  seen: Record<string, number>
  passed: Side | null
  lastMove: Move | null
}

export type PieceSetup = { hole: string, side: Side }
