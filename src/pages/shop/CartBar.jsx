import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { formatPrice } from '../../utils/format.js'

// Thanh giỏ hoa dính ở đáy màn hình khi khách đã chọn món.
// contact: nút Liên hệ thu gọn nằm trong thanh (thay cho nút nổi, để không đè lên nút chọn hoa).
export default function CartBar({ count, total, contact = null }) {
  return (
    <div className="cart-bar">
      <div className="cart-bar__inner">
        <p className="cart-bar__summary">
          <Icon name="bag" size={22} />
          <span>
            <strong>{formatPrice(total)}</strong>
            <small>{count} món đã chọn</small>
          </span>
        </p>
        <div className="cart-bar__actions">
          {contact}
          <Link to="/dat-hoa" className="btn btn--primary">
            Đặt hoa <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </div>
  )
}
