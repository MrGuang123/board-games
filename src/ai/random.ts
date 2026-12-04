/** 可设种子的伪随机。相同种子得到相同序列。 */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0
  if (state === 0) state = 0x6d2b79f5
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pickIndex(count: number, random: () => number): number {
  if (count <= 1) return 0
  return Math.min(count - 1, Math.floor(random() * count))
}
