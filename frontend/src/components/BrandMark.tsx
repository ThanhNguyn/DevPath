export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 5h14M5 12h14M5 19h14M8 5v14M16 5v14" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <rect x="3.5" y="3.5" width="3" height="3" fill="currentColor" />
      <rect x="14.5" y="10.5" width="3" height="3" fill="currentColor" />
      <rect x="6.5" y="17.5" width="3" height="3" fill="currentColor" />
      <path d="M6.5 5h8M16 6.5v4M14.5 12h-3M11.5 11.5l-3 6" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  )
}
