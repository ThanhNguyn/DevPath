import { useId } from 'react'

type DemoLayerToggleProps = {
  checked: boolean
  onChange: (checked: boolean) => void
}

export function DemoLayerToggle({ checked, onChange }: DemoLayerToggleProps) {
  const id = useId()
  return (
    <div className="demo-toggle">
      <input
        id={id}
        type="checkbox"
        className="demo-toggle-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label htmlFor={id} className="demo-toggle-label">
        <span className="demo-toggle-track" aria-hidden="true">
          <span className="demo-toggle-knob" />
        </span>
        <span>
          <span className="demo-toggle-title">Lớp minh hoạ demo</span>
          <span className="demo-toggle-note">
            {checked
              ? 'Đang phủ trạng thái minh hoạ lên catalog thật.'
              : 'Đang hiện đúng dữ liệu backend: tất cả unit chưa học, bậc 0.'}
          </span>
        </span>
      </label>
    </div>
  )
}
