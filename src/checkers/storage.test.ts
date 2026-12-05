import { describe, expect, it } from 'vitest'
import { CHECKERS_LOCAL_MATCH } from '@/checkers/match'
import { CHECKERS_MATCH_KEY, loadMatch, saveMatch, type CheckersStorage } from '@/checkers/storage'
import { CHECKERS_LEARN_KEY, loadLearn, saveLearn } from '@/checkers/learnStorage'
import { applyMove, createGame, legalMoves } from '@/checkers/rules'
import { CHECKERS_RULES_VERSION } from '@/checkers/types'

function memory(): CheckersStorage & { keys: () => string[] } {
  const records = new Map<string, string>()
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
    keys: () => [...records.keys()],
  }
}

describe('跳棋存档', () => {
  it('确认、停手和悔棋之后可以重放，损坏的存档不影响别的键', () => {
    const storage = memory()
    storage.setItem('five-in-a-row:match', '{"keep":true}')
    const start = createGame()
    const move = legalMoves(start)[0]
    const played = applyMove(start, move)
    if (!played.ok) throw new Error('开局应有合法着法')
    const current = { config: CHECKERS_LOCAL_MATCH, first: 'coral' as const, events: played.state.events, startedAt: 10, endedAt: null }
    expect(saveMatch(storage, { current, lastFinished: null })).toBeNull()
    const loaded = loadMatch(storage)
    expect(loaded.issue).toBeNull()
    expect(loaded.current?.events).toEqual(current.events)
    expect(storage.getItem('five-in-a-row:match')).toBe('{"keep":true}')

    storage.setItem(CHECKERS_MATCH_KEY, '{')
    expect(loadMatch(storage).issue).toBe('invalid')
    expect(storage.keys().filter((key) => key.startsWith('five-in-a-row'))).toEqual(['five-in-a-row:match'])
  })

  it('旧版当前局和最近完局迁移为双人，新版单条无效时保留另一条', () => {
    const storage = memory()
    const first = createGame()
    const coral = legalMoves(first).find((move) => move.kind === 'step')
    if (!coral) throw new Error('珊瑚应能走一步')
    const opened = applyMove(first, coral)
    if (!opened.ok) throw new Error('开局应有合法着法')
    const jade = legalMoves(opened.state).find((move) => move.kind === 'step')
    if (!jade) throw new Error('翡翠应能走一步')
    const cycle = [coral, jade, { ...coral, from: coral.to, to: coral.from }, { ...jade, from: jade.to, to: jade.from }]
    let game = first
    for (const move of [...cycle, ...cycle]) {
      const result = applyMove(game, move)
      if (!result.ok) throw new Error('来回走棋应当合法')
      game = result.state
    }
    expect(game.reason).toBe('repetition')
    const current = { first: 'coral', events: opened.state.events, startedAt: 10, endedAt: null }
    const lastFinished = { first: 'coral', events: game.events, startedAt: 1, endedAt: 5 }
    const archive = { version: 1, game: 'chinese-checkers', rules: CHECKERS_RULES_VERSION, current, lastFinished }
    storage.setItem(CHECKERS_MATCH_KEY, JSON.stringify(archive))
    const migrated = loadMatch(storage)
    expect(migrated).toEqual({
      current: { ...current, config: CHECKERS_LOCAL_MATCH },
      lastFinished: { ...lastFinished, config: CHECKERS_LOCAL_MATCH },
      issue: null,
    })

    saveMatch(storage, migrated)
    expect(JSON.parse(storage.getItem(CHECKERS_MATCH_KEY) ?? '{}').version).toBe(2)
    storage.setItem(CHECKERS_MATCH_KEY, JSON.stringify({
      ...archive,
      version: 2,
      current: { ...current, config: { mode: 'ai', level: 'unknown', human: 'coral' } },
      lastFinished: { ...lastFinished, config: CHECKERS_LOCAL_MATCH },
    }))
    expect(loadMatch(storage)).toEqual({ current: null, lastFinished: migrated.lastFinished, issue: 'invalid' })
  })

  it('学棋进度和棋谱手数分开保存，坏进度不会写成对局', () => {
    const storage = memory()
    saveLearn(storage, {
      completedLessonIds: ['step'],
      cursor: { lessonId: 'jump', sceneIndex: 1, events: [], hintLevel: 1 },
      records: { route: { watch: 1, follow: 0, watched: false, followed: false } },
      cursorIssue: false,
    })
    expect(loadLearn(storage).cursor?.lessonId).toBe('jump')
    storage.setItem(CHECKERS_LEARN_KEY, '{"version":1,"completedLessonIds":["step"],"cursor":{"lessonId":"jump","sceneIndex":1,"events":[{"type":"play","side":"coral","move":{"kind":"step","from":"q0r0","to":"q9r9"}}],"hintLevel":0}}')
    const broken = loadLearn(storage)
    expect(broken.cursor).toBeNull()
    expect(broken.cursorIssue).toBe(true)
    expect(broken.completedLessonIds).toEqual(['step'])
    expect(loadMatch(storage).current).toBeNull()
  })
})
