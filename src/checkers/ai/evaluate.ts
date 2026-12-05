import { HOLES, holesIn, neighbors, type Hole } from '@/checkers/board'
import type { CheckersAiLevel } from '@/checkers/match'
import { moveEnd, opponent, targetRegion } from '@/checkers/rules'
import type { CheckersState, Move, Side } from '@/checkers/types'

type Approach = {
  distance: number
  campDepth: number
  distances: number[]
  nearerHoles: string[]
}

const goals = { coral: holesIn('north'), jade: holesIn('south') }
const approach = new Map(HOLES.map((from) => [from.id, {
  coral: approachToCamp(from, 'coral'),
  jade: approachToCamp(from, 'jade'),
}]))

export function moveProgress(move: Move, side: Side): number {
  const from = approach.get(move.from)![side]
  const to = approach.get(moveEnd(move))![side]
  return (from.distance - to.distance) * (5 + 0.15 * from.distance)
    + (to.campDepth - from.campDepth) * 3
}

export function evaluate(state: CheckersState, side: Side, level: CheckersAiLevel): number {
  return valueFor(state, side, level) - valueFor(state, opponent(side), level)
}

function approachToCamp(from: Hole, side: Side): Approach {
  const distances = goals[side].map((to) => distanceBetween(from, to))
  const distance = Math.min(...distances)
  return {
    distance,
    campDepth: from.region === targetRegion(side) ? Math.abs(from.r) - 4 : 0,
    distances,
    nearerHoles: neighbors(from.id)
      .filter((next) => goals[side].some((goal) => distanceBetween(next, goal) < distance))
      .map((next) => next.id),
  }
}

function distanceBetween(from: Hole, to: Hole): number {
  const q = from.q - to.q
  const r = from.r - to.r
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
}

function valueFor(state: CheckersState, side: Side, level: CheckersAiLevel): number {
  let score = 0
  let farthest = 0
  let outside = 0
  let atMouth = 0
  const distances: number[][] = []
  for (const [id, owner] of Object.entries(state.occupants)) {
    if (owner !== side) continue
    const point = approach.get(id)![side]
    score += 3 * point.campDepth - 5 * point.distance
    if (level === 'beginner') continue
    farthest = Math.max(farthest, point.distance)
    outside += Number(point.distance > 0)
    atMouth += Number(point.campDepth === 1)
    const hasSupport = point.nearerHoles.some((next) => state.occupants[next] === side)
    score += Number(hasSupport) * 1.75 - 0.09 * point.distance ** 2
    if (level === 'advanced') distances.push(point.distances)
  }
  if (level === 'beginner') return score
  score -= farthest * 2 + atMouth * outside * 0.22
  if (level === 'advanced' && distances.length > 0 && distances.length <= goals[side].length) {
    score -= 2.8 * minimumAssignment(distances)
  }
  return score
}

// Hungarian algorithm. Distinct target holes keep several pieces from all aiming at the same gap.
function minimumAssignment(costs: number[][]): number {
  const columns = costs[0].length
  const rowPotential = new Float64Array(costs.length + 1)
  const columnPotential = new Float64Array(columns + 1)
  const assigned = new Int8Array(columns + 1)
  const previous = new Int8Array(columns + 1)
  const slack = new Float64Array(columns + 1)
  const visited = new Uint8Array(columns + 1)

  for (let row = 1; row <= costs.length; row += 1) {
    assigned[0] = row
    visited.fill(0)
    slack.fill(Infinity)
    let column = 0
    do {
      visited[column] = 1
      const currentRow = assigned[column]
      let delta = Infinity
      let nextColumn = 0
      for (let next = 1; next <= columns; next += 1) {
        if (visited[next]) continue
        const reduced = costs[currentRow - 1][next - 1] - rowPotential[currentRow] - columnPotential[next]
        if (reduced < slack[next]) {
          slack[next] = reduced
          previous[next] = column
        }
        if (slack[next] < delta) {
          delta = slack[next]
          nextColumn = next
        }
      }
      for (let next = 0; next <= columns; next += 1) {
        if (visited[next]) {
          rowPotential[assigned[next]] += delta
          columnPotential[next] -= delta
        } else {
          slack[next] -= delta
        }
      }
      column = nextColumn
    } while (assigned[column])
    do {
      const next = previous[column]
      assigned[column] = assigned[next]
      column = next
    } while (column)
  }
  return -columnPotential[0]
}
