import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { formatPrice } from '../../utils/format.js'
import { hasManyPrices, lowestPrice } from '../../utils/occasions.js'

// Thanh đặt dính ở đáy trang mẫu khi khách chưa chọn mẫu này: cuộn tới đâu nút chọn cũng nằm sẵn dưới ngón tay.
// Mẫu có một cách bán: bấm là cho vào giỏ. Nhiều cách bán: cuộn tới chỗ chọn cành / bó.
// cartCount > 0: giỏ đang có mẫu khác, thêm lối tắt sang trang đặt hoa. contact: nút Liên hệ thu gọn.
export default function BuyBar({ product, cart, cartCount, onChoose, contact = null }) {
  const many = hasManyPrices(product)

  return (
    <div className="cart-bar buy-bar">
      <div className="cart-bar__inner">
        <p className="buy-bar__summary">
          <span className="buy-bar__name">{product.name}</span>
          <strong>
            {many ? 'Từ ' : ''}
            {formatPrice(lowestPrice(product))}
          </strong>
        </p>
        <div className={`cart-bar__actions ${cartCount > 0 ? 'cart-bar__actions--full' : ''}`}>
          {contact}
          {cartCount > 0 && (
            <Link to="/dat-hoa" className="cart-bar__call buy-bar__cart" aria-label={`Giỏ hoa có ${cartCount} món, sang trang đặt hoa`}>
              <Icon name="bag" size={20} />
              <span>{cartCount}</span>
            </Link>
          )}
          {many ? (
            <button type="button" className="btn btn--primary" onClick={onChoose}>
              <span>
                Chọn<span className="buy-bar__more"> cách mua</span>
              </span>
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => cart.add(product.options[0].id)}>
              <Icon name="plus" size={18} />
              <span>
                Chọn<span className="buy-bar__more"> mẫu này</span>
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
