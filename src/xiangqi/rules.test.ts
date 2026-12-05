import { describe, expect, it } from 'vitest'
import { initialPlacements } from '@/xiangqi/board'
import { describeMove, listNotations } from '@/xiangqi/notation'
import { clickSquare, emptySelection } from '@/xiangqi/selection'
import {
  applyMove,
  createGame,
  createPosition,
  generalsFace,
  inCheck,
  iterateLegalMoves,
  judgeRepetition,
  legalMoves,
  moveReason,
  QUIET_LIMIT,
  replayFrom,
  undoLast,
} from '@/xiangqi/rules'
import type { HistoryMark, Move, Placement, Side, Square, XiangqiState } from '@/xiangqi/types'

function at(file: number, rank: number, side: Side, kind: Placement['kind']): Placement {
  return { file, rank, side, kind }
}

function move(from: Square, to: Square): Move {
  return { from, to }
}

function play(state: XiangqiState, from: Square, to: Square): XiangqiState {
  const applied = applyMove(state, move(from, to))
  expect(applied.ok, applied.ok ? '' : applied.reason).toBe(true)
  if (!applied.ok) throw new Error(applied.reason)
  return applied.state
}

function reason(state: XiangqiState, from: Square, to: Square): string | null {
  const applied = applyMove(state, move(from, to))
  return applied.ok ? null : applied.reason
}

describe('象棋家庭规则', () => {
  it('候选生成与逐点校验一致，回合推进会清理未知输入附带的字段', () => {
    let state = createGame()
    for (let ply = 0; ply < 12; ply += 1) {
      const candidates = legalMoves(state)
      const bruteForce: Move[] = []
      for (let rank = 0; rank < 10; rank += 1) {
        for (let file = 0; file < 9; file += 1) {
          if (state.board[rank][file]?.side !== state.turn) continue
          for (let toRank = 0; toRank < 10; toRank += 1) {
            for (let toFile = 0; toFile < 9; toFile += 1) {
              const candidate = { from: { file, rank }, to: { file: toFile, rank: toRank } }
              if (moveReason(state, candidate) === null) bruteForce.push(candidate)
            }
          }
        }
      }
      expect(candidates).toEqual(bruteForce)
      const captures = [...iterateLegalMoves(state, true)].filter(Boolean)
      expect(captures).toHaveLength(candidates.filter(({ to }) => state.board[to.rank][to.file]).length)
      const selected = candidates[(ply * 41) % candidates.length]
      const applied = applyMove(state, { ...selected, to: { ...selected.to, extra: 'ignored' }, bogus: 'ignored' })
      if (!applied.ok) throw new Error(applied.reason)
      expect(applied.state.moves.at(-1)?.to).toEqual(selected.to)
      expect(applied.state.moves.at(-1)).not.toHaveProperty('bogus')
      state = applied.state
    }
    expect(applyMove(state, { to: null }).ok).toBe(false)
    expect(applyMove(state, { from: { file: 1.5, rank: 4 }, to: { file: 2, rank: 4 } }).ok).toBe(false)
  })

  it('开局双方各 16 子，红方先走，将帅不照面', () => {
    const state = createGame()
    expect(initialPlacements()).toHaveLength(32)
    expect(state.board.flat().filter((piece) => piece?.side === 'red')).toHaveLength(16)
    expect(state.board.flat().filter((piece) => piece?.side === 'black')).toHaveLength(16)
    expect(state.board[0][0]?.kind).toBe('chariot')
    expect(state.board[0][4]).toEqual({ side: 'black', kind: 'general' })
    expect(state.board[2][1]).toEqual({ side: 'black', kind: 'cannon' })
    expect(state.board[3][4]).toEqual({ side: 'black', kind: 'soldier' })
    expect(state.board[6][4]).toEqual({ side: 'red', kind: 'soldier' })
    expect(state.board[7][7]).toEqual({ side: 'red', kind: 'cannon' })
    expect(state.board[9][4]).toEqual({ side: 'red', kind: 'general' })
    expect(state.turn).toBe('red')
    expect(state.status).toBe('playing')
    expect(state.inCheck).toBe(false)
    expect(generalsFace(state.board)).toBe(false)
    expect(legalMoves(state).length).toBeGreaterThan(20)
  })

  it('每种棋子都按阻挡和吃子限制走', () => {
    const palace = createPosition([
      at(4, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 5, 'red', 'soldier'),
    ], 'red')
    expect(reason(palace, { file: 4, rank: 9 }, { file: 4, rank: 8 })).toBeNull()
    expect(reason(palace, { file: 4, rank: 9 }, { file: 4, rank: 7 })).toContain('帅只能在九宫')
    expect(reason(palace, { file: 4, rank: 9 }, { file: 2, rank: 9 })).toContain('帅只能在九宫')

    const advisor = createPosition([
      at(4, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(3, 9, 'red', 'advisor'),
    ], 'red')
    expect(reason(advisor, { file: 3, rank: 9 }, { file: 4, rank: 8 })).toBeNull()
    expect(reason(advisor, { file: 3, rank: 9 }, { file: 3, rank: 8 })).toContain('仕只能在九宫')

    const elephant = createPosition([
      at(4, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 4, 'black', 'soldier'),
      at(2, 9, 'red', 'elephant'),
      at(6, 9, 'red', 'elephant'),
      at(3, 8, 'red', 'soldier'),
      at(2, 4, 'black', 'elephant'),
      at(3, 3, 'black', 'soldier'),
    ], 'red')
    expect(reason(elephant, { file: 2, rank: 9 }, { file: 4, rank: 7 })).toBe('相眼被挡。')
    expect(reason(elephant, { file: 6, rank: 9 }, { file: 8, rank: 7 })).toBeNull()
    const black = play(elephant, { file: 6, rank: 9 }, { file: 8, rank: 7 })
    expect(reason(black, { file: 2, rank: 4 }, { file: 0, rank: 6 })).toBe('象不能过河。')
    expect(reason(black, { file: 2, rank: 4 }, { file: 4, rank: 2 })).toBe('象眼被挡。')

    const horse = createPosition([
      at(4, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(1, 9, 'red', 'horse'),
      at(1, 8, 'red', 'soldier'),
    ], 'red')
    expect(reason(horse, { file: 1, rank: 9 }, { file: 2, rank: 7 })).toBe('马腿被挡。')
    expect(reason(horse, { file: 1, rank: 9 }, { file: 3, rank: 8 })).toBeNull()
    expect(reason(horse, { file: 1, rank: 9 }, { file: 1, rank: 7 })).toBe('马不能走到这里。')

    const chariot = createPosition([
      at(5, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(0, 9, 'red', 'chariot'),
      at(0, 6, 'black', 'soldier'),
    ], 'red')
    expect(reason(chariot, { file: 0, rank: 9 }, { file: 0, rank: 7 })).toBeNull()
    expect(reason(chariot, { file: 0, rank: 9 }, { file: 0, rank: 5 })).toBe('车的路线被挡住了。')
    expect(reason(chariot, { file: 0, rank: 9 }, { file: 0, rank: 6 })).toBeNull()

    const cannon = createPosition([
      at(5, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(1, 7, 'red', 'cannon'),
      at(1, 5, 'red', 'soldier'),
      at(1, 4, 'black', 'advisor'),
      at(1, 3, 'black', 'soldier'),
    ], 'red')
    expect(reason(cannon, { file: 1, rank: 7 }, { file: 4, rank: 7 })).toBeNull()
    expect(reason(cannon, { file: 1, rank: 7 }, { file: 1, rank: 6 })).toBeNull()
    expect(reason(cannon, { file: 1, rank: 7 }, { file: 1, rank: 3 })).toBe('炮中间隔了不止一个棋子。')
    expect(reason(cannon, { file: 1, rank: 7 }, { file: 1, rank: 4 })).toBeNull()
    const bare = createPosition([
      at(5, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(8, 7, 'red', 'cannon'),
      at(8, 3, 'black', 'soldier'),
    ], 'red')
    expect(reason(bare, { file: 8, rank: 7 }, { file: 8, rank: 3 })).toBe('炮吃子要隔一个棋子。')
    expect(reason(bare, { file: 8, rank: 7 }, { file: 8, rank: 4 })).toBeNull()

    const soldier = createPosition([
      at(4, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(4, 6, 'red', 'soldier'),
      at(2, 4, 'red', 'soldier'),
      at(0, 0, 'red', 'soldier'),
      at(8, 4, 'black', 'soldier'),
    ], 'red')
    expect(reason(soldier, { file: 4, rank: 6 }, { file: 3, rank: 6 })).toBe('兵还没过河，不能横走。')
    expect(reason(soldier, { file: 4, rank: 6 }, { file: 4, rank: 5 })).toBeNull()
    expect(reason(soldier, { file: 2, rank: 4 }, { file: 2, rank: 5 })).toBe('兵不能后退。')
    expect(reason(soldier, { file: 2, rank: 4 }, { file: 1, rank: 4 })).toBeNull()
    expect(reason(soldier, { file: 0, rank: 0 }, { file: 1, rank: 0 })).toBeNull()
    expect(reason(soldier, { file: 0, rank: 0 }, { file: 0, rank: 1 })).toBe('兵不能后退。')
    const blackTurn = play(soldier, { file: 2, rank: 4 }, { file: 1, rank: 4 })
    expect(reason(blackTurn, { file: 8, rank: 4 }, { file: 8, rank: 3 })).toBe('卒不能后退。')
    expect(reason(blackTurn, { file: 8, rank: 4 }, { file: 7, rank: 4 })).toBe('卒还没过河，不能横走。')
  })

  it('拒绝送将、将帅对脸、双将和揭开炮架', () => {
    const pinned = createPosition([
      at(4, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(4, 8, 'red', 'chariot'),
      at(4, 6, 'black', 'chariot'),
    ], 'red')
    expect(reason(pinned, { file: 4, rank: 8 }, { file: 3, rank: 8 })).toBe('这一着会让你的帅被将军。')

    const facing = createPosition([
      at(4, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 4, 'red', 'soldier'),
      at(0, 9, 'red', 'chariot'),
    ], 'red')
    expect(reason(facing, { file: 4, rank: 4 }, { file: 3, rank: 4 })).toBe('将帅不能对脸。')
    expect(reason(facing, { file: 0, rank: 9 }, { file: 1, rank: 9 })).toBeNull()

    const fork = createPosition([
      at(8, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 3, 'red', 'chariot'),
      at(3, 2, 'red', 'horse'),
      at(0, 3, 'black', 'chariot'),
    ], 'black')
    expect(inCheck(fork.board, 'black')).toBe(true)
    expect(reason(fork, { file: 0, rank: 3 }, { file: 4, rank: 3 })).toBe('这一着会让你的将被将军。')
    expect(reason(fork, { file: 4, rank: 0 }, { file: 5, rank: 0 })).toBeNull()

    const discovered = createPosition([
      at(5, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 8, 'red', 'chariot'),
      at(4, 6, 'red', 'chariot'),
    ], 'red')
    const checked = play(discovered, { file: 4, rank: 6 }, { file: 3, rank: 6 })
    expect(checked.inCheck).toBe(true)

    const screened = createPosition([
      at(5, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 6, 'red', 'cannon'),
      at(4, 3, 'black', 'chariot'),
      at(0, 4, 'black', 'cannon'),
    ], 'black')
    expect(screened.inCheck).toBe(true)
    const removed = play(screened, { file: 4, rank: 3 }, { file: 0, rank: 3 })
    expect(removed.inCheck).toBe(false)
    const added = play(screened, { file: 0, rank: 4 }, { file: 4, rank: 4 })
    expect(added.inCheck).toBe(false)
  })

  it('无合法着法时，被将军判将死，否则判困毙', () => {
    const mate = createPosition([
      at(3, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(4, 2, 'red', 'chariot'),
      at(2, 2, 'red', 'horse'),
      at(6, 2, 'red', 'horse'),
    ], 'black')
    expect(mate.status).toBe('won')
    expect(mate.reason).toBe('checkmate')
    expect(mate.winner).toBe('red')
    expect(legalMoves(mate)).toHaveLength(0)

    const stall = createPosition([
      at(3, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(0, 1, 'red', 'chariot'),
      at(2, 2, 'red', 'horse'),
      at(6, 2, 'red', 'horse'),
    ], 'black')
    expect(stall.inCheck).toBe(false)
    expect(stall.reason).toBe('stalemate')
    expect(stall.winner).toBe('red')
  })

  it('第三次同局面按长将、互将和普通重复区分，轮到的一方不同不算同一局面', () => {
    let repeated = createPosition([
      at(3, 9, 'red', 'general'),
      at(5, 0, 'black', 'general'),
    ], 'red')
    const cycle: Array<[Square, Square]> = [
      [{ file: 3, rank: 9 }, { file: 4, rank: 9 }],
      [{ file: 5, rank: 0 }, { file: 5, rank: 1 }],
      [{ file: 4, rank: 9 }, { file: 3, rank: 9 }],
      [{ file: 5, rank: 1 }, { file: 5, rank: 0 }],
    ]
    for (let index = 0; index < 7; index += 1) repeated = play(repeated, ...cycle[index % 4])
    expect(repeated.status).toBe('playing')
    repeated = play(repeated, ...cycle[3])
    expect(repeated.status).toBe('draw')
    expect(repeated.reason).toBe('repetition')

    let checking = createPosition([
      at(5, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(8, 1, 'red', 'chariot'),
    ], 'red')
    const checks: Array<[Square, Square]> = [
      [{ file: 8, rank: 1 }, { file: 8, rank: 0 }],
      [{ file: 4, rank: 0 }, { file: 4, rank: 1 }],
      [{ file: 8, rank: 0 }, { file: 8, rank: 1 }],
      [{ file: 4, rank: 1 }, { file: 4, rank: 0 }],
    ]
    for (let index = 0; index < 7; index += 1) checking = play(checking, ...checks[index % 4])
    expect(checking.status).toBe('playing')
    checking = play(checking, ...checks[3])
    expect(checking.reason).toBe('perpetual-check')
    expect(checking.loser).toBe('red')
    expect(checking.winner).toBe('black')

    const mark = (key: string, by: Side | null, check: boolean): HistoryMark => ({ key, by, check, capture: false })
    expect(judgeRepetition([
      mark('a', null, false),
      mark('b', 'red', true),
      mark('a', 'black', true),
      mark('b', 'red', true),
      mark('a', 'black', true),
    ])).toBe('draw')
    expect(judgeRepetition([
      mark('a', null, false),
      mark('b', 'red', false),
      mark('a', 'black', false),
      mark('b', 'red', false),
      mark('a', 'black', false),
    ])).toBe('draw')
  })

  it('同一着先判将死和困毙，再判重复，最后才计满 100 着不吃子', () => {
    const poised = createPosition([
      at(3, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(8, 1, 'red', 'chariot'),
      at(2, 2, 'red', 'horse'),
      at(6, 2, 'red', 'horse'),
    ], 'red')
    const mated = applyMove({ ...poised, quiet: QUIET_LIMIT - 1 }, move({ file: 8, rank: 1 }, { file: 8, rank: 0 }))
    expect(mated.ok).toBe(true)
    if (mated.ok) expect(mated.state.reason).toBe('checkmate')

    let almost = createPosition([
      at(5, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(8, 1, 'red', 'chariot'),
    ], 'red')
    const checks: Array<[Square, Square]> = [
      [{ file: 8, rank: 1 }, { file: 8, rank: 0 }],
      [{ file: 4, rank: 0 }, { file: 4, rank: 1 }],
      [{ file: 8, rank: 0 }, { file: 8, rank: 1 }],
      [{ file: 4, rank: 1 }, { file: 4, rank: 0 }],
    ]
    for (let index = 0; index < 7; index += 1) almost = play(almost, ...checks[index % 4])
    const judged = applyMove({ ...almost, quiet: QUIET_LIMIT - 1 }, move(...checks[3]))
    expect(judged.ok).toBe(true)
    if (judged.ok) expect(judged.state.reason).toBe('perpetual-check')

    const counting = createPosition([
      at(5, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(0, 9, 'red', 'chariot'),
      at(0, 4, 'black', 'soldier'),
    ], 'red')
    const stepped = play(counting, { file: 0, rank: 9 }, { file: 1, rank: 9 })
    expect(stepped.quiet).toBe(1)
    const captured = play({ ...counting, quiet: QUIET_LIMIT - 1 }, { file: 0, rank: 9 }, { file: 0, rank: 4 })
    expect(captured.status).toBe('playing')
    expect(captured.quiet).toBe(0)
    const drawn = play({ ...counting, quiet: QUIET_LIMIT - 1 }, { file: 0, rank: 9 }, { file: 1, rank: 9 })
    expect(drawn.reason).toBe('no-capture')
  })

  it('悔棋后恢复被吃子、轮次、重复次数和终局', () => {
    let state = createPosition([
      at(5, 9, 'red', 'general'),
      at(4, 0, 'black', 'general'),
      at(8, 1, 'red', 'chariot'),
      at(1, 7, 'red', 'cannon'),
      at(1, 4, 'black', 'soldier'),
      at(1, 5, 'red', 'soldier'),
    ], 'red')
    state = play(state, { file: 1, rank: 7 }, { file: 1, rank: 4 })
    expect(state.board[4][1]?.kind).toBe('cannon')
    expect(state.quiet).toBe(0)
    state = undoLast(state)
    expect(state.turn).toBe('red')
    expect(state.board[4][1]).toEqual({ side: 'black', kind: 'soldier' })
    expect(state.quiet).toBe(0)
    expect(state.moves).toHaveLength(0)

    const checks: Array<[Square, Square]> = [
      [{ file: 8, rank: 1 }, { file: 8, rank: 0 }],
      [{ file: 4, rank: 0 }, { file: 4, rank: 1 }],
      [{ file: 8, rank: 0 }, { file: 8, rank: 1 }],
      [{ file: 4, rank: 1 }, { file: 4, rank: 0 }],
    ]
    for (const step of checks.concat(checks)) state = play(state, ...step)
    expect(state.reason).toBe('perpetual-check')
    state = undoLast(state)
    expect(state.status).toBe('playing')
    expect(replayFrom(createPosition(state.start, state.first), state.moves)?.status).toBe('playing')
  })

  it('合法目标与拒绝原因一致，点选可以预览后再确认', () => {
    const state = createGame()
    for (const candidate of legalMoves(state)) expect(reason(state, candidate.from, candidate.to)).toBeNull()
    expect(reason(state, { file: 1, rank: 7 }, { file: 4, rank: 4 })).toBeTruthy()

    const selected = clickSquare(state, emptySelection, { file: 7, rank: 7 }, false)
    expect(selected.selection.from).toEqual({ file: 7, rank: 7 })
    const preview = clickSquare(state, selected.selection, { file: 4, rank: 7 }, true)
    expect(preview.move).toBeNull()
    expect(preview.selection.preview).toEqual({ file: 4, rank: 7 })
    const committed = clickSquare(state, preview.selection, { file: 4, rank: 7 }, true)
    expect(committed.move).toEqual(move({ file: 7, rank: 7 }, { file: 4, rank: 7 }))
    const direct = clickSquare(state, selected.selection, { file: 4, rank: 7 }, false)
    expect(direct.move?.to).toEqual({ file: 4, rank: 7 })
    const cancelled = clickSquare(state, selected.selection, { file: 7, rank: 7 }, true)
    expect(cancelled.selection.from).toBeNull()
    const switched = clickSquare(state, preview.selection, { file: 6, rank: 7 }, true)
    expect(switched.move).toBeNull()
    expect(switched.selection.preview).toEqual({ file: 6, rank: 7 })
    const blocked = clickSquare(state, selected.selection, { file: 7, rank: 2 }, false)
    expect(blocked.move).toBeNull()
    expect(blocked.selection.message).toContain('炮')
  })
})

describe('中文记谱', () => {
  it('用局面和起止点生成记谱，翻转视角不改变谱着', () => {
    const state = createGame()
    const opening = move({ file: 7, rank: 7 }, { file: 4, rank: 7 })
    expect(describeMove(state, opening).line).toBe('炮二平五')
    const horse = move({ file: 1, rank: 9 }, { file: 2, rank: 7 })
    expect(describeMove(state, horse).line).toBe('马八进七')
    const after = play(state, opening.from, opening.to)
    expect(describeMove(after, move({ file: 1, rank: 0 }, { file: 2, rank: 2 })).line).toBe('马2进3')
    expect(listNotations([opening, move({ file: 1, rank: 0 }, { file: 2, rank: 2 })]).map((item) => item.line))
      .toEqual(['炮二平五', '马2进3'])

    const doubled = createPosition([
      at(5, 9, 'red', 'general'),
      at(3, 0, 'black', 'general'),
      at(4, 8, 'red', 'chariot'),
      at(4, 6, 'red', 'chariot'),
      at(0, 3, 'red', 'soldier'),
      at(0, 5, 'red', 'soldier'),
      at(0, 6, 'red', 'soldier'),
    ], 'red')
    expect(describeMove(doubled, move({ file: 4, rank: 6 }, { file: 4, rank: 5 })).line).toBe('前车进一')
    expect(describeMove(doubled, move({ file: 4, rank: 8 }, { file: 4, rank: 7 })).line).toBe('后车进一')
    expect(describeMove(doubled, move({ file: 0, rank: 3 }, { file: 0, rank: 2 })).line).toBe('前兵进一')
    expect(describeMove(doubled, move({ file: 0, rank: 5 }, { file: 0, rank: 4 })).line).toBe('中兵进一')
    expect(describeMove(doubled, move({ file: 0, rank: 6 }, { file: 0, rank: 5 })).line).toBe('后兵进一')
    for (const candidate of legalMoves(doubled)) {
      const note = describeMove(doubled, candidate)
      const twins = legalMoves(doubled).filter((item) => describeMove(doubled, item).base === note.base)
      expect(note.ambiguous).toBe(twins.length > 1)
    }
  })
})
