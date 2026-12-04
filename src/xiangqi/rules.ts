import {
  cloneBoard,
  crossedRiver,
  findGeneral,
  inPalace,
  initialPlacements,
  onBoard,
  onOwnSide,
  pieceAt,
  placePieces,
  sameSquare,
} from '@/xiangqi/board'
import {
  XIANGQI_RULES_VERSION,
  type Board,
  type HistoryMark,
  type Kind,
  type Move,
  type Piece,
  type Placement,
  type Side,
  type Square,
  type XiangqiState,
} from '@/xiangqi/types'

export const QUIET_LIMIT = 100

const KIND_CODE: Record<Kind, string> = {
  general: 'g',
  advisor: 'a',
  elephant: 'e',
  horse: 'h',
  chariot: 'r',
  cannon: 'c',
  soldier: 's',
}

export function opponent(side: Side): Side {
  return side === 'red' ? 'black' : 'red'
}

export function positionKey(board: Board, turn: Side): string {
  let text = turn === 'red' ? 'r' : 'b'
  for (const row of board) {
    for (const piece of row) text += piece ? `${piece.side === 'red' ? 'R' : 'B'}${KIND_CODE[piece.kind]}` : '.'
  }
  return text
}

export function createGame(): XiangqiState {
  return createPosition(initialPlacements(), 'red')
}

export function createPosition(pieces: Placement[], turn: Side): XiangqiState {
  const board = placePieces(pieces)
  return finish({
    rules: XIANGQI_RULES_VERSION,
    board,
    turn,
    first: turn,
    start: pieces.map((piece) => ({ ...piece })),
    status: 'playing',
    winner: null,
    loser: null,
    reason: null,
    moves: [],
    quiet: 0,
    history: [{ key: positionKey(board, turn), by: null, check: false, capture: false }],
    inCheck: inCheck(board, turn),
  })
}

export function inCheck(board: Board, side: Side): boolean {
  const general = findGeneral(board, side)
  if (!general) return false
  return squareAttacked(board, opponent(side), general) || generalsFace(board)
}

export function generalsFace(board: Board): boolean {
  const red = findGeneral(board, 'red')
  const black = findGeneral(board, 'black')
  if (!red || !black || red.file !== black.file) return false
  const [start, end] = red.rank < black.rank ? [red.rank, black.rank] : [black.rank, red.rank]
  for (let rank = start + 1; rank < end; rank += 1) {
    if (board[rank][red.file]) return false
  }
  return true
}

export function moveReason(state: XiangqiState, move: Move): string | null {
  if (state.status !== 'playing') return '这局已经结束。'
  if (!onBoard(move.from.file, move.from.rank) || !onBoard(move.to.file, move.to.rank)) return '这里不在棋盘上。'
  if (sameSquare(move.from, move.to)) return '这一着没有走动。'
  const piece = pieceAt(state.board, move.from)
  if (!piece) return '这里没有棋子。'
  if (piece.side !== state.turn) return '这是对方的棋子。'
  const target = pieceAt(state.board, move.to)
  if (target?.side === piece.side) return '这里有自己的棋子。'
  const geometry = geometryReason(state.board, piece, move.from, move.to)
  if (geometry) return geometry
  if (!kingUnsafe(state.board, piece.side, move)) return null
  return generalsFace(moveOn(state.board, move))
    ? '将帅不能对脸。'
    : `这一着会让你的${piece.side === 'red' ? '帅' : '将'}被将军。`
}

export function legalMoves(state: XiangqiState): Move[] {
  if (state.status !== 'playing') return []
  return legalMovesOn(state.board, state.turn)
}

export function applyMove(state: XiangqiState, move: Move): { ok: true, state: XiangqiState } | { ok: false, reason: string } {
  const reason = moveReason(state, move)
  if (reason) return { ok: false, reason }
  const captured = pieceAt(state.board, move.to)
  const board = moveOn(state.board, move)
  const turn = opponent(state.turn)
  const check = inCheck(board, turn)
  return {
    ok: true,
    state: finish({
      ...state,
      board,
      turn,
      status: 'playing',
      winner: null,
      loser: null,
      reason: null,
      moves: [...state.moves, { ...move, side: state.turn, check, capture: Boolean(captured) }],
      quiet: captured ? 0 : state.quiet + 1,
      history: [...state.history, { key: positionKey(board, turn), by: state.turn, check, capture: Boolean(captured) }],
      inCheck: check,
    }),
  }
}

export function replayFrom(start: XiangqiState, moves: Move[]): XiangqiState | null {
  let state = start
  for (const move of moves) {
    const applied = applyMove(state, move)
    if (!applied.ok) return null
    state = applied.state
  }
  return state
}

const replayFrames = new WeakMap<readonly Move[], XiangqiState[]>()

export function replay(moves: Move[]): XiangqiState | null {
  return replayTo(moves, moves.length)
}

export function replayTo(moves: readonly Move[], count: number): XiangqiState | null {
  const end = Math.max(0, Math.min(count, moves.length))
  let frames = replayFrames.get(moves)
  if (!frames) {
    frames = [createGame()]
    replayFrames.set(moves, frames)
  }
  for (let index = frames.length; index <= end; index += 1) {
    const applied = applyMove(frames[index - 1], moves[index - 1])
    if (!applied.ok) return null
    frames.push(applied.state)
  }
  return frames[end] ?? null
}

export function undoLast(state: XiangqiState): XiangqiState {
  if (state.moves.length === 0) return state
  return replayFrom(createPosition(state.start, state.first), state.moves.slice(0, -1)) ?? state
}

export function judgeRepetition(history: HistoryMark[]): Side | 'draw' {
  const key = history[history.length - 1]?.key
  const indexes: number[] = []
  history.forEach((mark, index) => {
    if (mark.key === key) indexes.push(index)
  })
  const recent = indexes.slice(-3)
  const left = history.slice(recent[0] + 1, recent[1] + 1)
  const right = history.slice(recent[1] + 1, recent[2] + 1)
  const always = (side: Side) => {
    const mine = [...left, ...right].filter((mark) => mark.by === side)
    return mine.length > 0 && mine.every((mark) => mark.check)
  }
  const red = always('red')
  const black = always('black')
  if (red && !black) return 'red'
  if (black && !red) return 'black'
  return 'draw'
}

function finish(state: XiangqiState): XiangqiState {
  if (state.status !== 'playing') return state
  if (legalMovesOn(state.board, state.turn).length === 0) {
    return {
      ...state,
      status: 'won',
      winner: opponent(state.turn),
      loser: state.turn,
      reason: state.inCheck ? 'checkmate' : 'stalemate',
    }
  }
  const current = state.history[state.history.length - 1]?.key
  const seen = state.history.filter((mark) => mark.key === current).length
  if (seen >= 3) {
    const judged = judgeRepetition(state.history)
    if (judged === 'draw') return { ...state, status: 'draw', reason: 'repetition', winner: null, loser: null }
    return { ...state, status: 'won', winner: opponent(judged), loser: judged, reason: 'perpetual-check' }
  }
  if (state.quiet >= QUIET_LIMIT) return { ...state, status: 'draw', reason: 'no-capture', winner: null, loser: null }
  return state
}

function legalMovesOn(board: Board, side: Side): Move[] {
  const moves: Move[] = []
  for (let rank = 0; rank < board.length; rank += 1) {
    for (let file = 0; file < board[rank].length; file += 1) {
      const piece = board[rank][file]
      if (!piece || piece.side !== side) continue
      const from = { file, rank }
      for (let toRank = 0; toRank < board.length; toRank += 1) {
        for (let toFile = 0; toFile < board[toRank].length; toFile += 1) {
          const to = { file: toFile, rank: toRank }
          const target = board[toRank][toFile]
          if (target?.side === side) continue
          if (geometryReason(board, piece, from, to) !== null) continue
          if (kingUnsafe(board, side, { from, to })) continue
          moves.push({ from, to })
        }
      }
    }
  }
  return moves
}

function kingUnsafe(board: Board, side: Side, move: Move): boolean {
  return inCheck(moveOn(board, move), side)
}

function moveOn(board: Board, move: Move): Board {
  const next = cloneBoard(board)
  next[move.to.rank][move.to.file] = next[move.from.rank][move.from.file]
  next[move.from.rank][move.from.file] = null
  return next
}

function geometryReason(board: Board, piece: Piece, from: Square, to: Square): string | null {
  if (piece.kind === 'general') return generalReason(piece.side, from, to)
  if (piece.kind === 'advisor') return advisorReason(piece.side, from, to)
  if (piece.kind === 'elephant') return elephantReason(board, piece.side, from, to)
  if (piece.kind === 'horse') return horseReason(board, from, to)
  if (piece.kind === 'chariot') return chariotReason(board, from, to)
  if (piece.kind === 'cannon') return cannonReason(board, from, to)
  return soldierReason(piece.side, from, to)
}

function generalReason(side: Side, from: Square, to: Square): string | null {
  const orthogonal = Math.abs(to.file - from.file) + Math.abs(to.rank - from.rank) === 1
  if (orthogonal && inPalace(side, from) && inPalace(side, to)) return null
  return `${side === 'red' ? '帅' : '将'}只能在九宫里直着走一步。`
}

function advisorReason(side: Side, from: Square, to: Square): string | null {
  const diagonal = Math.abs(to.file - from.file) === 1 && Math.abs(to.rank - from.rank) === 1
  if (diagonal && inPalace(side, from) && inPalace(side, to)) return null
  return `${side === 'red' ? '仕' : '士'}只能在九宫里斜着走一步。`
}

function elephantReason(board: Board, side: Side, from: Square, to: Square): string | null {
  const fileStep = to.file - from.file
  const rankStep = to.rank - from.rank
  const name = side === 'red' ? '相' : '象'
  if (Math.abs(fileStep) !== 2 || Math.abs(rankStep) !== 2) return `${name}不能走到这里。`
  if (!onOwnSide(side, from.rank) || !onOwnSide(side, to.rank)) return `${name}不能过河。`
  if (board[from.rank + rankStep / 2][from.file + fileStep / 2]) return side === 'red' ? '相眼被挡。' : '象眼被挡。'
  return null
}

function horseReason(board: Board, from: Square, to: Square): string | null {
  const fileStep = to.file - from.file
  const rankStep = to.rank - from.rank
  const leg = Math.abs(fileStep) === 1 && Math.abs(rankStep) === 2
    ? { file: 0, rank: Math.sign(rankStep) }
    : Math.abs(fileStep) === 2 && Math.abs(rankStep) === 1
      ? { file: Math.sign(fileStep), rank: 0 }
      : null
  if (!leg) return '马不能走到这里。'
  if (board[from.rank + leg.rank][from.file + leg.file]) return '马腿被挡。'
  return null
}

function chariotReason(board: Board, from: Square, to: Square): string | null {
  const between = squaresBetween(from, to)
  if (!between) return '车不能走到这里。'
  if (between.some((square) => pieceAt(board, square))) return '车的路线被挡住了。'
  return null
}

function cannonReason(board: Board, from: Square, to: Square): string | null {
  const between = squaresBetween(from, to)
  if (!between) return '炮不能走到这里。'
  const screens = between.filter((square) => pieceAt(board, square)).length
  if (!pieceAt(board, to)) return screens === 0 ? null : '炮要走到空处，中间不能有子。'
  if (screens === 1) return null
  return screens === 0 ? '炮吃子要隔一个棋子。' : '炮中间隔了不止一个棋子。'
}

function soldierReason(side: Side, from: Square, to: Square): string | null {
  const fileStep = to.file - from.file
  const rankStep = to.rank - from.rank
  const forward = side === 'red' ? -1 : 1
  const name = side === 'red' ? '兵' : '卒'
  if (fileStep === 0 && rankStep === -forward) return `${name}不能后退。`
  if (rankStep === 0 && fileStep !== 0) {
    if (Math.abs(fileStep) !== 1) return `${name}不能走到这里。`
    return crossedRiver(side, from.rank) ? null : `${name}还没过河，不能横走。`
  }
  if (fileStep === 0 && rankStep === forward) return null
  return `${name}不能走到这里。`
}

function squaresBetween(from: Square, to: Square): Square[] | null {
  if (from.file !== to.file && from.rank !== to.rank) return null
  const fileStep = Math.sign(to.file - from.file)
  const rankStep = Math.sign(to.rank - from.rank)
  const squares: Square[] = []
  let file = from.file + fileStep
  let rank = from.rank + rankStep
  while (file !== to.file || rank !== to.rank) {
    squares.push({ file, rank })
    file += fileStep
    rank += rankStep
  }
  return squares
}

function squareAttacked(board: Board, side: Side, target: Square): boolean {
  for (let rank = 0; rank < board.length; rank += 1) {
    for (let file = 0; file < board[rank].length; file += 1) {
      const piece = board[rank][file]
      if (!piece || piece.side !== side) continue
      const from = { file, rank }
      if (sameSquare(from, target)) continue
      if (piece.kind === 'cannon') {
        const between = squaresBetween(from, target)
        if (between && between.filter((square) => pieceAt(board, square)).length === 1) return true
        continue
      }
      if (geometryReason(board, piece, from, target) === null) return true
    }
  }
  return false
}
