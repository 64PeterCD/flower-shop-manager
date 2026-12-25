import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import Icon from '../../components/Icon.jsx'
import usePageTitle from '../../hooks/usePageTitle.js'
import { copyText, orderMessage, telLink, zaloLink } from '../../utils/contact.js'
import { trackUrl } from '../../utils/myOrders.js'
import { formatPhone, formatPrice } from '../../utils/format.js'
import { whenText } from '../../utils/pickupTime.js'
import { readJson, STORAGE_KEYS } from '../../utils/storage.js'
import PaymentPanel from './PaymentPanel.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

const APPS = { zalo: 'Zalo', messenger: 'Messenger' }

// Đã gửi đơn. Đơn đặt trước: bước cuối là nhắn đơn cho shop qua Zalo / Messenger (nội dung chép sẵn),
// vì chủ shop xem tin nhắn nhanh hơn mở web. Đơn mua tại quầy: hiện ngay số tiền và cách trả.
export default function OrderDone() {
  usePageTitle('Đã gửi đơn')
  const [order] = useState(() => readJson(STORAGE_KEYS.lastOrder, null, sessionStorage))
  const [sent, setSent] = useState(null) // { app, copied }
  const [linkCopied, setLinkCopied] = useState(null)

  if (!order) return <Navigate to="/" replace />

  const shop = order.shop
  const atShop = order.fulfillment === 'AtShop'
  const zalo = shop.zaloPhone ?? shop.phone
  const message = orderMessage(order)
  const canMessage = !atShop && Boolean(zalo || shop.messengerUrl)

  // Chép ngay lúc bấm (trình duyệt chỉ cho chép khi người dùng vừa bấm); link tự mở app chat.
  function copyFor(app) {
    copyText(message).then((copied) => setSent({ app, copied }))
  }

  async function copyAgain() {
    const copied = await copyText(message)
    setSent({ app: null, copied })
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
        {atShop && <p className="muted">Đưa mã đơn này cho người bán rồi trả tiền bên dưới.</p>}

        {atShop && <PaymentPanel order={order} />}

        {canMessage && (
          <section className="panel done__send" aria-labelledby="send-title">
            <h2 id="send-title">Bước cuối: nhắn đơn cho shop</h2>
            <p>Shop xem tin nhắn nhanh nhất. Bấm một nút, nội dung đơn đã được chép sẵn.</p>
            <div className="done__send-buttons">
              {zalo && (
                <a href={zaloLink(zalo)} target="_blank" rel="noreferrer" className="btn btn--zalo btn--lg" onClick={() => copyFor('zalo')}>
                  <Icon name="chat" size={20} /> Gửi đơn qua Zalo
                </a>
              )}
              {shop.messengerUrl && (
                <a href={shop.messengerUrl} target="_blank" rel="noreferrer" className="btn btn--messenger btn--lg" onClick={() => copyFor('messenger')}>
                  <Icon name="messenger" size={20} /> Gửi đơn qua Messenger
                </a>
              )}
            </div>
            <p className="done__hint">
              Trong khung chat, <strong>giữ tay vào ô nhập tin</strong>, chọn <strong>Dán</strong> rồi bấm <strong>Gửi</strong>.
            </p>
            {sent?.copied === true && (
              <p className="done__copied" role="status">
                <Icon name="check" size={18} /> Đã chép nội dung đơn{sent.app ? `, đang mở ${APPS[sent.app]}` : ''}.
              </p>
            )}
            {sent?.copied === false && (
              <p className="done__copied done__copied--bad" role="status">
                Máy không cho chép tự động. Bạn chép đoạn bên dưới, hoặc chỉ cần nhắn mã đơn <strong>{order.code}</strong> cho shop.
              </p>
            )}
            <details className="done__message" open={sent?.copied === false}>
              <summary>Xem nội dung sẽ gửi</summary>
              <pre>{message}</pre>
              <button type="button" className="btn btn--light btn--sm" onClick={copyAgain}>
                <Icon name="copy" size={18} /> Chép lại
              </button>
            </details>
          </section>
        )}

        {!atShop && (
          <p className="muted">
            Shop sẽ gọi hoặc nhắn số <strong>{formatPhone(order.phone)}</strong> để xác nhận và báo tiền. Bạn chưa cần trả trước.
          </p>
        )}

        {!atShop && order.trackingToken && (
          <section className="panel done__track" aria-labelledby="track-title">
            <h2 id="track-title">Theo dõi đơn</h2>
            <p>Mở trang này lúc nào cũng được để xem shop làm tới đâu và xem ảnh hoa trước khi giao.</p>
            <Link to={`/don/${order.trackingToken}`} className="btn btn--outline btn--lg">
              <Icon name="eye" size={20} /> Xem đơn của tôi
            </Link>
            <button type="button" className="link-button" onClick={() => copyText(trackUrl(order.trackingToken)).then(setLinkCopied)}>
              Chép link để mở lại sau
            </button>
            {linkCopied !== null && (
              <p className={`done__copied ${linkCopied ? '' : 'done__copied--bad'}`} role="status">
                {linkCopied ? (
                  <>
                    <Icon name="check" size={18} /> Đã chép link.
                  </>
                ) : (
                  'Máy không cho chép tự động. Bạn mở trang rồi lưu lại trong trình duyệt nhé.'
                )}
              </p>
            )}
          </section>
        )}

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
          {order.cardMessage && (
            <p>
              <span className="done__label">Ghi thiệp:</span> {order.cardMessage}
            </p>
          )}
          {order.bannerText && (
            <p>
              <span className="done__label">Băng rôn:</span> {order.bannerText}
            </p>
          )}
        </div>

        <div className="done__actions">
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
