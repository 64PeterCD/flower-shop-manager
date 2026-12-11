import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { telLink } from '../../utils/contact.js'
import { formatPhone, formatPrice } from '../../utils/format.js'

// Thanh giỏ hoa dính ở đáy màn hình khi khách đã chọn món.
// shop: có thì thêm nút gọi shop (thay cho nút nổi, vốn bị ẩn khi thanh giỏ hiện).
export default function CartBar({ count, total, shop = null }) {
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
          {shop?.phone && (
            <a href={telLink(shop.phone)} className="cart-bar__call" aria-label={`Gọi shop ${formatPhone(shop.phone)}`}>
              <Icon name="phone" size={20} />
            </a>
          )}
          <Link to="/dat-hoa" className="btn btn--primary">
            Đặt hoa <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </div>
  )
}
