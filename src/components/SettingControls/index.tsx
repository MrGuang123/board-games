export function SettingChoices<Value extends string>({
  name,
  group,
  options,
  value,
  onChange,
}: {
  name: string
  group: string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-muted">{name}</legend>
      <div className={options.length === 2 ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-3 gap-2'}>
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={group}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center justify-center rounded-xl border border-panel-line bg-white/5 px-1 text-center text-sm text-body peer-checked:border-accent peer-checked:bg-accent peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function SettingSwitch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="flex min-h-11 items-center justify-between gap-4 rounded-xl px-1 text-left"
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="switch-track" data-on={checked ? 'true' : 'false'} />
    </button>
  )
}
