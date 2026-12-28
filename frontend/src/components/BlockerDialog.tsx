import { useEffect, useRef, type KeyboardEvent } from 'react'
import { Button } from './Button'

type BlockerDialogProps = {
  exhausted: boolean
  onDetour: () => void
  onDebt: () => void
  onClose: () => void
}

export function BlockerDialog({ exhausted, onDetour, onDebt, onClose }: BlockerDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const first = dialogRef.current?.querySelector<HTMLElement>('button')
    first?.focus()
  }, [])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (!nodes || nodes.length === 0) return
    const list = Array.from(nodes)
    const first = list[0]
    const last = list[list.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="blocker-title"
        aria-describedby="blocker-desc"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <p className="kicker">Blocker · Prove</p>
        <h2 id="blocker-title" className="dialog-title">
          {exhausted ? 'Bạn đã dùng hết 2 lần thử' : 'Gặp blocker giữa Prove?'}
        </h2>
        <p id="blocker-desc" className="dialog-desc">
          {exhausted
            ? 'Đổi cách để đi tiếp. Bài làm hiện tại vẫn được giữ nguyên.'
            : 'Bạn có thể học bổ sung 1 micro-task rồi làm lại, hoặc ghi nợ để đi tiếp ở bậc Giải thích.'}
        </p>
        <div className="dialog-options">
          <div className="dialog-option">
            <h3 className="dialog-option-title">Học bổ sung (1 micro-task)</h3>
            <p>Ôn lại tham số mặc định và viết lại hàm bằng vòng for, rồi làm lại Prove từ đầu.</p>
            <Button onClick={onDetour}>Học bổ sung (1 micro-task)</Button>
          </div>
          <div className="dialog-option">
            <h3 className="dialog-option-title">Ghi nợ, tiếp tục</h3>
            <p>
              Ghi nợ “Tham số mặc định &amp; phạm vi” vào Today, nhận bậc 1 (Giải thích) và
              sang Commit.
            </p>
            <Button variant="secondary" onClick={onDebt}>
              Ghi nợ, tiếp tục
            </Button>
          </div>
        </div>
        <button type="button" className="text-button" onClick={onClose}>
          Đóng, ở lại Prove
        </button>
      </div>
    </div>
  )
}
