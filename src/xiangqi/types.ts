export const XIANGQI_RULES_VERSION = 'family-v1'

export type Side = 'red' | 'black'
export type Kind = 'general' | 'advisor' | 'elephant' | 'horse' | 'chariot' | 'cannon' | 'soldier'
export type Piece = { side: Side, kind: Kind }
export type Square = { file: number, rank: number }
export type Move = { from: Square, to: Square }
export type Placement = Square & { side: Side, kind: Kind }

export type EndReason = 'checkmate' | 'stalemate' | 'perpetual-check' | 'repetition' | 'no-capture'
export type MatchStatus = 'playing' | 'won' | 'draw'

export type PlayedMove = Move & { side: Side, check: boolean, capture: boolean }

export type HistoryMark = {
  key: string
  by: Side | null
  check: boolean
  capture: boolean
}

export type Board = Array<Array<Piece | null>>

export type XiangqiState = {
  rules: typeof XIANGQI_RULES_VERSION
  board: Board
  turn: Side
  first: Side
  start: Placement[]
  status: MatchStatus
  winner: Side | null
  loser: Side | null
  reason: EndReason | null
  moves: PlayedMove[]
  quiet: number
  history: HistoryMark[]
  inCheck: boolean
}
