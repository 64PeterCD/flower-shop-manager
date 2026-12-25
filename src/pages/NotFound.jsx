import { Link, useLocation } from 'react-router'
import Emoji from '../components/Emoji.jsx'
import usePageTitle from '../hooks/usePageTitle.js'

// Route path="*": bắt mọi URL không khớp route nào.
export default function NotFound() {
  usePageTitle('Không tìm thấy trang')
  const { pathname } = useLocation()

  return (
    <main className="notfound">
      <div className="notfound__art" aria-hidden="true">
        <Emoji name="wilted-flower" size={112} />
      </div>
      <h1>Không tìm thấy trang này</h1>
      <p className="muted">Đường dẫn "{pathname}" không tồn tại. Có thể trang đã được chuyển đi hoặc bạn gõ nhầm địa chỉ.</p>
      <Link to="/" className="btn btn--primary">
        Xem bảng giá hoa
      </Link>
    </main>
  )
}
