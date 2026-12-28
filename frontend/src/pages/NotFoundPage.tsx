import { Link } from 'react-router-dom'
import { Doodle } from '../components/Doodle'

export function NotFoundPage() {
  return (
    <section className="not-found">
      <Doodle variant="star" className="doodle-404" />
      <h1 className="not-found-title">Không tìm thấy trang</h1>
      <p className="not-found-text">Đường dẫn này không có trong DevPath.</p>
      <Link to="/" className="btn btn-primary">
        Về Today
      </Link>
    </section>
  )
}
