import type { ReactNode } from 'react'

type IconProps = {
  size?: number
}

function Glyph({ size = 22, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function UndoIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M8 8 4 12l4 4" />
      <path d="M4 12h9.5a5.5 5.5 0 1 1 0 7H13" />
    </Glyph>
  )
}

export function RestartIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M20 12a8 8 0 1 1-2.2-5.5" />
      <path d="M20 4v5h-5" />
    </Glyph>
  )
}

export function CameraIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4 9h3l1.5-2h7L17 9h3v9H4z" />
      <circle cx="12" cy="13.5" r="3" />
    </Glyph>
  )
}

export function TopViewIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
    </Glyph>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3V20.5M4.8 7.2l1.6 1.3M17.6 15.5l1.6 1.3M4.8 16.8l1.6-1.3M17.6 8.5l1.6-1.3" />
    </Glyph>
  )
}

export function HelpIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.2 2.4c-.7.3-1.2.9-1.2 1.6V14" />
      <path d="M12 17h.01" />
    </Glyph>
  )
}

export function LearnIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M5 5.5h5.2A2.3 2.3 0 0 1 12.5 7.8V19H7.2A2.2 2.2 0 0 0 5 21.2z" />
      <path d="M19 5.5h-5.2A2.3 2.3 0 0 0 11.5 7.8V19h5.3A2.2 2.2 0 0 1 19 21.2z" />
    </Glyph>
  )
}

export function BackIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M15 5 8 12l7 7" />
    </Glyph>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Glyph>
  )
}

export function MenuIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M5 7h14M5 12h14M5 17h14" />
    </Glyph>
  )
}

export function NewGameIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 5v14M5 12h14" />
    </Glyph>
  )
}
