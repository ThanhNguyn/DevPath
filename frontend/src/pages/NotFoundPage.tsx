import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="band band-ink not-found" aria-labelledby="not-found-title">
      <div className="shell">
        <div className="not-found-inner">
        <svg
          className="not-found-mark"
          width="220"
          height="120"
          viewBox="0 0 220 120"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M10 60 H74 M94 60 H142"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <rect
            x="74"
            y="36"
            width="20"
            height="48"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M156 42 L186 42 L186 78 L166 98 L156 78 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          <circle cx="10" cy="60" r="3" fill="currentColor" />
          <path d="M142 55 L152 60 L142 65 Z" fill="currentColor" />
        </svg>
        <p className="not-found-code" aria-hidden="true">
          404
        </p>
        <p className="kicker kicker-on-dark">Ngoài bản đồ</p>
        <h1 id="not-found-title" className="page-title page-title-on-dark">
          Không tìm thấy trang
        </h1>
        <p className="not-found-text">
          Đường dẫn này không có trong DevPath. Quay lại Today để tiếp tục việc chính, hoặc mở
          Roadmap để chọn một unit.
        </p>
        <div className="action-row">
          <Link className="btn btn-primary btn-on-dark-field" to="/">
            Về Today
          </Link>
          <Link className="btn btn-secondary btn-on-dark-ghost" to="/roadmap">
            Mở Roadmap
          </Link>
        </div>
        </div>
      </div>
    </section>
  )
}
