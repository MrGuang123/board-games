export function Rhyme({ lines, compact = false }: { lines: readonly string[], compact?: boolean }) {
  return (
    <section
      aria-label="先念一遍"
      className={compact
        ? 'rounded-2xl border border-panel-line bg-panel px-4 py-3'
        : 'rounded-2xl bg-white/5 px-3 py-3'}
    >
      <h2 className="text-sm text-muted">先念一遍</h2>
      <ol className={compact ? 'mt-1 list-none p-0 font-serif text-lg leading-8 text-title' : 'mt-1 list-none p-0 font-serif text-xl leading-8 text-title'}>
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ol>
    </section>
  )
}

export function RhymeCue({ line }: { line: string }) {
  return <p className="font-serif text-base leading-7 text-title">口诀：{line}</p>
}
