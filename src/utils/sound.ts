import type { Player } from '@/game/types'
import { useSettings } from '@/stores/settings'

export type SoundName = 'place' | 'illegal' | 'undo' | 'win' | 'draw' | 'lose'

let context: AudioContext | null = null
let master: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
const lastPlayed = new Map<SoundName, number>()

function getContext(): AudioContext | null {
  if (context) return context
  const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  try {
    context = new AudioCtor()
    master = context.createGain()
    master.gain.value = 0.4
    master.connect(context.destination)
    return context
  } catch {
    return null
  }
}

export function unlockAudio(): void {
  const ctx = getContext()
  if (ctx?.state === 'suspended') void ctx.resume()
}

function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer
  const duration = 0.4
  const length = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1
  noiseBuffer = buffer
  return buffer
}

function envelope(ctx: AudioContext, duration: number, peak = 0.8): GainNode {
  const gain = ctx.createGain()
  const now = ctx.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  return gain
}

function tone(ctx: AudioContext, frequency: number, duration: number, peak: number, delay = 0): void {
  if (!master) return
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(master)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function playPlace(ctx: AudioContext, player: Player): void {
  if (!master) return
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = player === 'black' ? 1700 : 2300
  band.Q.value = 1.4
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx)
  const gain = envelope(ctx, 0.09, 0.55)
  source.connect(band)
  band.connect(gain)
  gain.connect(master)
  source.start()
  source.stop(ctx.currentTime + 0.1)
  tone(ctx, player === 'black' ? 168 : 214, 0.09, 0.28)
}

function playIllegal(ctx: AudioContext): void {
  tone(ctx, 118, 0.12, 0.45)
}

function playUndo(ctx: AudioContext): void {
  if (!master) return
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.8
  const now = ctx.currentTime
  band.frequency.setValueAtTime(1700, now)
  band.frequency.exponentialRampToValueAtTime(380, now + 0.2)
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx)
  const gain = envelope(ctx, 0.2, 0.35)
  source.connect(band)
  band.connect(gain)
  gain.connect(master)
  source.start()
  source.stop(now + 0.22)
}

function playWin(ctx: AudioContext): void {
  tone(ctx, 523.25, 0.42, 0.22, 0)
  tone(ctx, 659.25, 0.42, 0.22, 0.16)
  tone(ctx, 783.99, 0.48, 0.24, 0.32)
}

function playLose(ctx: AudioContext): void {
  tone(ctx, 392, 0.36, 0.14, 0)
  tone(ctx, 261.63, 0.4, 0.12, 0.18)
}

function playDraw(ctx: AudioContext): void {
  tone(ctx, 392, 0.4, 0.16, 0)
  tone(ctx, 493.88, 0.4, 0.16, 0.14)
}

export function playEffect(name: SoundName, player: Player = 'black'): void {
  const now = performance.now()
  const previous = lastPlayed.get(name) ?? -Infinity
  if (now - previous < 50) return
  lastPlayed.set(name, now)
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  if (name === 'place') playPlace(ctx, player)
  else if (name === 'illegal') playIllegal(ctx)
  else if (name === 'undo') playUndo(ctx)
  else if (name === 'win') playWin(ctx)
  else if (name === 'lose') playLose(ctx)
  else playDraw(ctx)
}

export function play(name: SoundName, player: Player = 'black'): void {
  if (!useSettings.getState().sound) return
  playEffect(name, player)
}
