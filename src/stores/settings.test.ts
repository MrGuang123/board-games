import { describe, expect, it } from 'vitest'
import { sanitizeSettings } from '@/stores/settings'

describe('设置校验', () => {
  it('无效数据回退默认值，合法字段保留', () => {
    expect(sanitizeSettings(null).sound).toBe(true)
    expect(sanitizeSettings('nope').showCoordinates).toBe(true)
    expect(sanitizeSettings({ reducedMotion: 'sometimes' }).reducedMotion).toBe('system')
    expect(
      sanitizeSettings({
        sound: false,
        showCoordinates: false,
        confirm: 'always',
        touchConfirm: false,
        reducedMotion: 'on',
        showMoveNumbers: true,
        extra: 1,
      }),
    ).toMatchObject({
      sound: false,
      showCoordinates: false,
      confirm: 'always',
      reducedMotion: 'on',
      showMoveNumbers: true,
    })
    expect(sanitizeSettings({ lastMatchConfig: { mode: 'pvp' } }).lastMatchConfig).toEqual({ mode: 'pvp' })
    expect(sanitizeSettings({ lastMatchConfig: { mode: 'ai', level: 'nope', human: 'white' } }).lastMatchConfig).toEqual({
      mode: 'ai',
      level: 'medium',
      human: 'white',
    })
    expect(sanitizeSettings(null).lastMatchConfig).toEqual({ mode: 'ai', level: 'medium', human: 'black' })
    expect(sanitizeSettings(null).confirm).toBe('touch')
    expect(sanitizeSettings({ touchConfirm: false }).confirm).toBe('off')
    expect(sanitizeSettings({ touchConfirm: true }).confirm).toBe('touch')
  })

  it('在现有设置中补充棋盘与表现默认值，并保留切换后的值', () => {
    expect(sanitizeSettings({ sound: false, boardView: 'missing', presentation: 'missing' })).toMatchObject({
      sound: false,
      boardView: '3d',
      presentation: 'standard',
    })
    expect(sanitizeSettings({ boardView: '2d', presentation: 'playful' })).toMatchObject({
      boardView: '2d',
      presentation: 'playful',
    })
  })
})
