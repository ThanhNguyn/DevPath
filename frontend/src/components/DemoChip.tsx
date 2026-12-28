type DemoChipProps = {
  className?: string
  label?: string
}

export function DemoChip({ className, label = 'Dữ liệu demo' }: DemoChipProps) {
  return <span className={className ? `demo-chip ${className}` : 'demo-chip'}>{label}</span>
}
