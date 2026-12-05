import { describe, expect, it } from 'vitest'
import { XIANGQI_LEARN_KEY, loadLearn, saveLearn } from '@/xiangqi/learnStorage'
import { XIANGQI_LOCAL_MATCH } from '@/xiangqi/match'
import { applyMove, createGame, legalMoves, replay } from '@/xiangqi/rules'
import { XIANGQI_MATCH_KEY, loadMatch, saveMatch, type XiangqiStorage } from '@/xiangqi/storage'
import { XIANGQI_RULES_VERSION } from '@/xiangqi/types'

function memory(): XiangqiStorage & { keys: () => string[] } {
  const records = new Map<string, string>()
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
    keys: () => [...records.keys()],
  }
}

describe('象棋存档', () => {
  it('对局可以按着法重放，损坏的当前局不会写掉其他存档', () => {
    const storage = memory()
    storage.setItem('five-in-a-row:match', '{"keep":true}')
    const move = legalMoves(createGame())[0]
    const played = applyMove(createGame(), move)
    if (!played.ok) throw new Error('开局应有合法着法')
    const current = { config: XIANGQI_LOCAL_MATCH, moves: played.state.moves.map(({ from, to }) => ({ from, to })), startedAt: 5, endedAt: null }
    expect(saveMatch(storage, { current, lastFinished: null })).toBeNull()
    expect(loadMatch(storage).current?.moves).toEqual(current.moves)
    expect(storage.getItem('five-in-a-row:match')).toBe('{"keep":true}')

    storage.setItem(XIANGQI_MATCH_KEY, '{')
    expect(loadMatch(storage).issue).toBe('invalid')
    expect(loadLearn(storage).watched).toEqual([])
  })

  it('读取旧版双人存档的续局和最近完局，两条记录各自校验', () => {
    const storage = memory()
    const circuit = [
      { from: { file: 1, rank: 9 }, to: { file: 2, rank: 7 } },
      { from: { file: 1, rank: 0 }, to: { file: 2, rank: 2 } },
      { from: { file: 2, rank: 7 }, to: { file: 1, rank: 9 } },
      { from: { file: 2, rank: 2 }, to: { file: 1, rank: 0 } },
    ]
    const current = { moves: circuit.slice(0, 2), startedAt: 8, endedAt: null }
    const lastFinished = { moves: [...circuit, ...circuit], startedAt: 2, endedAt: 6 }
    expect(replay(lastFinished.moves)?.reason).toBe('repetition')
    const legacy = { version: 1, game: 'xiangqi', rules: XIANGQI_RULES_VERSION, current, lastFinished }
    storage.setItem(XIANGQI_MATCH_KEY, JSON.stringify(legacy))

    expect(loadMatch(storage)).toEqual({
      current: { ...current, config: XIANGQI_LOCAL_MATCH },
      lastFinished: { ...lastFinished, config: XIANGQI_LOCAL_MATCH },
      issue: null,
    })

    storage.setItem(XIANGQI_MATCH_KEY, JSON.stringify({ ...legacy, version: 2,
      current: { ...current, config: { mode: 'ai', level: 'invalid', human: 'red' } },
      lastFinished: { ...lastFinished, config: { mode: 'ai', level: 'advanced', human: 'black' } },
    }))
    expect(loadMatch(storage)).toEqual({
      current: null,
      lastFinished: { ...lastFinished, config: { mode: 'ai', level: 'advanced', human: 'black' } },
      issue: 'invalid',
    })
  })

  it('看完示范和亲手解题分开保存，坏的课内着法不会变成对局', () => {
    const storage = memory()
    saveLearn(storage, {
      watched: ['board/watch-chariot'],
      solved: ['board/move-chariot'],
      completedLessonIds: [],
      cursor: { lessonId: 'pieces', sceneIndex: 1, moves: [], hintLevel: 1 },
      cursorIssue: false,
    })
    const loaded = loadLearn(storage)
    expect(loaded.watched).toEqual(['board/watch-chariot'])
    expect(loaded.solved).toEqual(['board/move-chariot'])
    expect(loaded.cursor?.lessonId).toBe('pieces')

    storage.setItem(XIANGQI_LEARN_KEY, JSON.stringify({
      version: 1,
      watched: ['board/watch-chariot'],
      solved: ['board/move-chariot'],
      completedLessonIds: [],
      cursor: {
        lessonId: 'board',
        sceneIndex: 1,
        moves: [{ from: { file: 0, rank: 0 }, to: { file: 1, rank: 0 } }],
        hintLevel: 0,
      },
    }))
    const broken = loadLearn(storage)
    expect(broken.cursor).toBeNull()
    expect(broken.cursorIssue).toBe(true)
    expect(broken.solved).toEqual(['board/move-chariot'])
    expect(loadMatch(storage).current).toBeNull()
  })
})
