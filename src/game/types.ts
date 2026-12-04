export type Player = 'black' | 'white'
export type Cell = Player | null
export type Point = { x: number; y: number }
export type Move = { point: Point; player: Player }
export type WinLine = Point[]
export type GameStatus = 'playing' | 'won' | 'draw'

export type GameState = {
  board: Cell[]
  moves: Move[]
  currentPlayer: Player
  status: GameStatus
  winner: Player | null
  winLines: WinLine[]
}

export type PlaceResult =
  | { ok: true; state: GameState }
  | { ok: false; reason: 'out_of_bounds' | 'occupied' | 'game_over' }

export type GameMode = 'pvp' | 'ai'
export type AiLevel = 'easy' | 'medium' | 'hard'
export type MatchConfig = { mode: 'pvp' } | { mode: 'ai'; level: AiLevel; human: Player }
