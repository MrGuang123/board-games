export type BoardAiInput<State, Level> = { state: State, level: Level, version: number, seed: number }
export type BoardAiRequest<State, Level> = BoardAiInput<State, Level> & { id: number, purpose: 'move' }
export type BoardAiResponse<Move> = { id: number, version: number, move: Move | null }
export type BoardHintInput<State> = { state: State, version: number }
export type BoardHintRequest<State> = BoardHintInput<State> & { id: number, purpose: 'hint' }
export type BoardHintResponse<Hint> = { id: number, version: number, purpose: 'hint', hint: Hint | null }
export type RequestBoardHint<State, Hint> = (input: BoardHintInput<State>, receive: (hint: Hint | null) => void) => () => void

type BoardJob<State, Level, Hint> =
  | { purpose: 'move', input: BoardAiInput<State, Level>, accept: (move: unknown) => boolean, fail: () => void }
  | { purpose: 'hint', input: BoardHintInput<State>, receive: (hint: Hint | null) => void }

const WORKER_TIMEOUT_MS = 1500
const FALLBACK_TIMEOUT_MS = 100
const FALLBACK_SLICE_MS = 4

export function createBoardAiClient<State, Level, Hint = never>(
  spawnWorker: () => Worker,
  iterateMoves: (state: State) => Iterator<unknown>,
) {
  let worker: Worker | undefined
  let active: { purpose: BoardJob<State, Level, Hint>['purpose'], cancel: () => void } | undefined
  let sequence = 0

  function closeWorker() {
    worker?.terminate()
    worker = undefined
  }

  function request(job: BoardJob<State, Level, Hint>) {
    active?.cancel()
    const message = { ...job.input, id: ++sequence, purpose: job.purpose }
    const current = { purpose: job.purpose, cancel }
    let timer: ReturnType<typeof setTimeout>
    let searching = true

    function cancel() {
      if (active !== current) return
      active = undefined
      clearTimeout(timer)
      if (searching) {
        closeWorker()
      } else if (worker) {
        worker.onmessage = null
        worker.onerror = null
        worker.onmessageerror = null
      }
    }

    function fallback() {
      if (active !== current) return
      if (job.purpose === 'hint') {
        searching = true
        cancel()
        job.receive(null)
        return
      }
      const { input, accept, fail } = job
      clearTimeout(timer)
      closeWorker()
      searching = false
      const deadline = performance.now() + FALLBACK_TIMEOUT_MS
      const moves = iterateMoves(input.state)

      function findMove() {
        if (active !== current) return
        const slice = performance.now() + FALLBACK_SLICE_MS
        while (performance.now() < deadline) {
          const next = moves.next()
          if (next.done) break
          if (next.value && accept(next.value)) {
            cancel()
            return
          }
          if (active !== current) return
          if (performance.now() >= slice) {
            timer = setTimeout(findMove, 0)
            return
          }
        }
        cancel()
        fail()
      }

      timer = setTimeout(findMove, 0)
    }

    active = current
    try {
      const connection = worker ??= spawnWorker()
      connection.onmessage = ({ data }: MessageEvent<BoardAiResponse<unknown> | BoardHintResponse<Hint>>) => {
        if (worker !== connection || active !== current) return
        if (data?.id !== message.id || data.version !== message.version) return
        searching = false
        if (job.purpose === 'hint' && 'hint' in data && data.purpose === 'hint') {
          cancel()
          job.receive(data.hint)
        } else if (job.purpose === 'move' && 'move' in data && data.move && job.accept(data.move)) {
          cancel()
        } else {
          fallback()
        }
      }
      connection.onerror = fallback
      connection.onmessageerror = fallback
      timer = setTimeout(fallback, WORKER_TIMEOUT_MS)
      connection.postMessage(message)
    } catch {
      fallback()
    }
    return cancel
  }

  return {
    request(input: BoardAiInput<State, Level>, accept: (move: unknown) => boolean, fail: () => void) {
      return request({ purpose: 'move', input, accept, fail })
    },
    requestHint(input: BoardHintInput<State>, receive: (hint: Hint | null) => void) {
      if (active?.purpose === 'move') {
        receive(null)
        return () => undefined
      }
      return request({ purpose: 'hint', input, receive })
    },
    dispose() {
      active?.cancel()
      closeWorker()
    },
  }
}
