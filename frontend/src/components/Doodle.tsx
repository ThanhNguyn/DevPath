export type DoodleVariant = 'spark' | 'star' | 'arrow' | 'check'

type DoodleProps = {
  variant?: DoodleVariant
  className?: string
}

function DoodleShape({ variant }: { variant: DoodleVariant }) {
  switch (variant) {
    case 'star':
      return (
        <path d="M32 8 C34 18 36 23 44 25 C37 28 34 33 33 43 C31 34 28 28 19 27 C27 24 30 19 32 8 Z" />
      )
    case 'arrow':
      return (
        <>
          <path d="M10 42 C18 40 26 34 32 25 C36 19 42 15 50 14" />
          <path d="M40 11 C44 12 47 13 51 14 C49 18 47 21 45 25" />
        </>
      )
    case 'check':
      return (
        <>
          <path d="M13 34 C19 39 24 44 29 50 C35 37 43 25 54 13" />
          <path d="M48 10 C51 10 53 11 56 12" />
        </>
      )
    default:
      return (
        <>
          <path d="M31 8 C30 14 30 19 30 24" />
          <path d="M45 13 C41 17 38 20 35 23" />
          <path d="M53 27 C47 28 42 29 37 30" />
          <path d="M18 15 C21 19 23 22 25 25" />
          <path d="M13 34 C18 32 22 31 26 30" />
          <path d="M28 46 C29 39 29 35 29 31" />
        </>
      )
  }
}

// Nét 2.5px thực tế: viewBox 64 vẽ ở 56px nên strokeWidth = 2.5 * 64 / 56 ≈ 2.86.
export function Doodle({ variant = 'spark', className }: DoodleProps) {
  return (
    <svg
      className={className ? `doodle ${className}` : 'doodle'}
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.86"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <DoodleShape variant={variant} />
    </svg>
  )
}
