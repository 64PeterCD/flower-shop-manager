import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import Icon from '../../components/Icon.jsx'
import usePageTitle from '../../hooks/usePageTitle.js'
import { copyText, orderMessage, telLink, zaloLink } from '../../utils/contact.js'
import { formatPhone, formatPrice } from '../../utils/format.js'
import { whenText } from '../../utils/pickupTime.js'
import { readJson, STORAGE_KEYS } from '../../utils/storage.js'
import PaymentPanel from './PaymentPanel.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

// Đã gửi đơn: mã đơn, tóm tắt, nút nhắn Zalo (chép sẵn tin nhắn) và gọi shop.
// Đơn mua tại quầy: hiện ngay số tiền và cách trả.
export default function OrderDone() {
  usePageTitle('Đã gửi đơn')
  const [order] = useState(() => readJson(STORAGE_KEYS.lastOrder, null, sessionStorage))
  const [copied, setCopied] = useState(null)

  if (!order) return <Navigate to="/" replace />

  const shop = order.shop
  const atShop = order.fulfillment === 'AtShop'
  const zalo = shop.zaloPhone ?? shop.phone
  const message = orderMessage(order)

  async function openZalo() {
    const ok = await copyText(message)
    setCopied(ok)
    window.open(zaloLink(zalo), '_blank', 'noopener')
  }

  return (
    <div className="shop-page">
      <ShopHeader shop={shop} compact />
      <main className="done">
        <div className="done__mark" aria-hidden="true">
          <Icon name="check" size={40} />
        </div>
        <h1>Shop đã nhận đơn</h1>
        <p className="done__code">{order.code}</p>
        {atShop ? (
          <p className="muted">Đưa mã đơn này cho người bán rồi trả tiền bên dưới.</p>
        ) : (
          <p className="muted">
            Shop sẽ gọi hoặc nhắn Zalo số <strong>{formatPhone(order.phone)}</strong> để xác nhận và báo tiền. Bạn chưa cần trả trước.
          </p>
        )}

        {atShop && <PaymentPanel order={order} />}

        <div className="panel done__summary">
          <ul>
            {order.items.map((item) => (
              <li key={`${item.optionId}-${item.optionName}`}>
                <span>
                  {item.quantity} × {item.productName} ({item.optionName})
                </span>
                <strong>{formatPrice(item.lineTotal)}</strong>
              </li>
            ))}
            {order.budget && (
              <li>
                <span>Làm theo ý{order.occasion ? ` (${order.occasion})` : ''}</span>
                <strong>khoảng {formatPrice(order.budget)}</strong>
              </li>
            )}
          </ul>
          <p>
            {order.fulfillment === 'Delivery' ? `Giao tới: ${order.address}` : atShop ? 'Mua tại shop' : 'Tới shop lấy'}
            <br />
            {whenText(order)}
          </p>
        </div>

        <div className="done__actions">
          {!atShop && zalo && (
            <button type="button" className="btn btn--zalo btn--lg" onClick={openZalo}>
              <Icon name="chat" size={20} /> Nhắn Zalo cho shop
            </button>
          )}
          {copied === true && <p className="done__copied" role="status">Đã chép sẵn nội dung đơn, mở Zalo rồi dán vào khung chat.</p>}
          {copied === false && (
            <p className="done__copied" role="status">
              Không chép tự động được, bạn chỉ cần gửi mã đơn <strong>{order.code}</strong> cho shop.
            </p>
          )}
          {!atShop && shop.phone && (
            <a href={telLink(shop.phone)} className="btn btn--outline btn--lg">
              <Icon name="phone" size={20} /> Gọi shop {formatPhone(shop.phone)}
            </a>
          )}
          {order.fulfillment === 'Pickup' && shop.mapUrl && (
            <a href={shop.mapUrl} className="btn btn--outline btn--lg" target="_blank" rel="noreferrer">
              <Icon name="pin" size={20} /> Chỉ đường tới shop
            </a>
          )}
          <Link to="/" className="btn btn--light">
            Về bảng giá
          </Link>
        </div>
      </main>
    </div>
  )
}
