import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { getOrderTrack } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import Emoji from '../../components/Emoji.jsx'
import Icon from '../../components/Icon.jsx'
import Lightbox from '../../components/Lightbox.jsx'
import Photo from '../../components/Photo.jsx'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { copyText, telLink, zaloLink } from '../../utils/contact.js'
import { formatDateTime, formatPhone, formatPrice, formatShortTime } from '../../utils/format.js'
import { forgetOrder, recentOrders, trackUrl } from '../../utils/myOrders.js'
import { trackHeadline, trackSteps } from '../../utils/orderStatus.js'
import { whenText } from '../../utils/pickupTime.js'
import ShopFooter from './ShopFooter.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

const REFRESH_MS = 45000
const HOW = { Delivery: 'Giao tận nơi', Pickup: 'Tới shop lấy', AtShop: 'Mua tại shop' }

// Trang theo dõi đơn (/don/<mã theo dõi>): khách mở link là thấy đơn tới bước nào, ảnh hoa shop chụp khi làm xong,
// và soát lại chữ ghi thiệp / băng rôn. Không cần tài khoản; ai có link mới xem được nên trang không hiện số điện thoại, địa chỉ.
// Đơn còn đang chạy thì trang tự hỏi lại máy chủ.
export default function TrackOrder() {
  const { token } = useParams()
  const { menu } = useMenu()
  const shop = menu?.shop
  const [state, setState] = useState({ order: null, loading: true, error: null, missing: false, at: null })
  const [viewing, setViewing] = useState(false)
  const [copied, setCopied] = useState(null)
  usePageTitle(state.order ? `Đơn ${state.order.code}` : 'Theo dõi đơn')

  useEffect(() => {
    let ignore = false
    let finished = false // đơn đã xong / đã hủy / không có: thôi hỏi lại

    async function load() {
      if (!/^[a-f0-9]{32}$/.test(token)) {
        finished = true
        setState({ order: null, loading: false, error: null, missing: true, at: null })
        return
      }
      try {
        const order = await getOrderTrack(token)
        if (ignore) return
        finished = order.status === 'Completed' || order.status === 'Cancelled'
        setState({ order, loading: false, error: null, missing: false, at: new Date() })
      } catch (failure) {
        if (ignore) return
        if (failure.response?.status === 404) {
          finished = true
          forgetOrder(token)
          setState({ order: null, loading: false, error: null, missing: true, at: null })
        } else {
          // Mất mạng giữa chừng: giữ nội dung đang xem, chỉ báo là chưa cập nhật được.
          setState((current) => ({ ...current, loading: false, error: getErrorMessage(failure) }))
        }
      }
    }

    const refresh = () => !finished && document.visibilityState === 'visible' && load()
    load()
    const timer = setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      ignore = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [token])

  const { order, loading, error, missing, at } = state
  const zalo = shop?.zaloPhone ?? shop?.phone

  let body
  if (missing) {
    body = (
      <div className="empty">
        <Emoji name="magnifying-glass-tilted-left" size={56} />
        <p>Không tìm thấy đơn này. Link có thể bị thiếu chữ, hoặc đơn đã được shop xóa.</p>
        {shop?.phone && (
          <a href={telLink(shop.phone)} className="btn btn--outline btn--sm">
            <Icon name="phone" size={18} /> Gọi shop {formatPhone(shop.phone)}
          </a>
        )}
        <Link to="/" className="btn btn--primary btn--sm">
          Xem bảng giá
        </Link>
      </div>
    )
  } else if (!order) {
    body = <ApiState loading={loading} error={error} onRetry={() => window.location.reload()} />
  } else {
    const headline = trackHeadline(order)
    const cancelled = order.status === 'Cancelled'
    const editable = order.status === 'New' || order.status === 'Preparing'
    const amount = order.finalAmount ?? (order.itemsTotal > 0 ? order.itemsTotal : null)
    const others = recentOrders().filter((item) => item.token !== token)
    body = (
      <>
        <header className="track__head">
          <Emoji name={headline.emoji} size={56} />
          <div>
            <p className="track__code">Đơn {order.code}</p>
            <h1>{headline.title}</h1>
            <p className="track__note">{headline.note}</p>
          </div>
        </header>

        {order.readyPhotoUrl && !cancelled && (
          <figure className="track__photo">
            <button type="button" onClick={() => setViewing(true)} aria-label="Xem ảnh hoa lớn hơn">
              <Photo src={order.readyPhotoUrl} alt={`Hoa của đơn ${order.code} shop vừa làm xong`} sizes="(min-width: 600px) 520px, 92vw" eager />
            </button>
            <figcaption>Ảnh shop chụp khi làm xong. Bấm vào ảnh để xem lớn.</figcaption>
          </figure>
        )}

        {!cancelled && (
          <ol className="track__steps" aria-label="Các bước của đơn">
            {trackSteps(order).map((step) => (
              <li key={step.label} className={`track__step track__step--${step.state}`} aria-current={step.state === 'now' ? 'step' : undefined}>
                <span className="track__dot" aria-hidden="true">
                  {step.state === 'done' && <Icon name="check" size={16} />}
                </span>
                <span className="track__label">{step.label}</span>
                {step.at && <time dateTime={step.at}>{formatShortTime(step.at)}</time>}
              </li>
            ))}
          </ol>
        )}

        <section className="panel track__summary" aria-labelledby="track-order-title">
          <h2 id="track-order-title">Đơn gồm</h2>
          <ul className="track__items">
            {order.items.map((item, index) => (
              <li key={index}>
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
            {amount !== null && (
              <li className="track__total">
                <span>{order.finalAmount != null ? 'Số tiền' : 'Tạm tính'}</span>
                <strong>{formatPrice(amount)}</strong>
              </li>
            )}
          </ul>
          {order.isPaid && (
            <p className="track__paid">
              <Icon name="check" size={18} /> Shop đã nhận tiền
            </p>
          )}
          <dl className="track__facts">
            <div>
              <dt>Nhận hoa</dt>
              <dd>
                {HOW[order.fulfillment]}, {whenText(order)}
              </dd>
            </div>
            {order.receiverName && (
              <div>
                <dt>Người nhận</dt>
                <dd>{order.receiverName}</dd>
              </div>
            )}
            {order.cardMessage && (
              <div>
                <dt>Ghi trên thiệp</dt>
                <dd className="track__quote">{order.cardMessage}</dd>
              </div>
            )}
            {order.bannerText && (
              <div>
                <dt>Chữ băng rôn</dt>
                <dd className="track__quote">{order.bannerText}</dd>
              </div>
            )}
          </dl>
          {editable && (order.cardMessage || order.bannerText) && <p className="track__hint">Thấy sai chữ? Nhắn shop sửa sớm, trước khi shop làm xong.</p>}
        </section>

        <div className="done__actions">
          {shop?.phone && (
            <a href={telLink(shop.phone)} className="btn btn--outline btn--lg">
              <Icon name="phone" size={20} /> Gọi shop {formatPhone(shop.phone)}
            </a>
          )}
          {zalo && (
            <a href={zaloLink(zalo)} target="_blank" rel="noreferrer" className="btn btn--zalo btn--lg">
              <Icon name="chat" size={20} /> Nhắn Zalo cho shop
            </a>
          )}
          {order.fulfillment === 'Pickup' && shop?.mapUrl && !cancelled && (
            <a href={shop.mapUrl} className="btn btn--outline btn--lg" target="_blank" rel="noreferrer">
              <Icon name="pin" size={20} /> Chỉ đường tới shop
            </a>
          )}
          <button type="button" className="btn btn--light" onClick={() => copyText(trackUrl(token)).then(setCopied)}>
            <Icon name="copy" size={18} /> Chép link trang này
          </button>
          {copied !== null && (
            <p className={`done__copied ${copied ? '' : 'done__copied--bad'}`} role="status">
              {copied ? 'Đã chép link.' : 'Máy không cho chép tự động. Bạn chép địa chỉ trên thanh trình duyệt nhé.'}
            </p>
          )}
          <Link to="/" className="btn btn--light">
            Về bảng giá
          </Link>
        </div>

        <p className="track__fresh" role="status">
          {error
            ? `Chưa cập nhật được: ${error}`
            : `Đặt lúc ${formatDateTime(order.createdAt)}. ${cancelled || order.status === 'Completed' ? 'Xem' : 'Trang tự cập nhật, xem'} lúc ${formatShortTime(at)}.`}
        </p>

        {others.length > 0 && (
          <p className="track__others">
            Đơn khác trên máy này:{' '}
            {others.map((item) => (
              <Link key={item.token} to={`/don/${item.token}`}>
                {item.code}
              </Link>
            ))}
          </p>
        )}

        {viewing && order.readyPhotoUrl && (
          <Lightbox photos={[{ src: order.readyPhotoUrl, alt: `Hoa của đơn ${order.code}` }]} label={`Ảnh hoa của đơn ${order.code}`} onClose={() => setViewing(false)} />
        )}
      </>
    )
  }

  return (
    <div className="shop-page">
      {/* Trang riêng của từng đơn: dặn máy tìm kiếm đừng lưu lại, phòng khi khách dán link ở chỗ công khai. */}
      <meta name="robots" content="noindex, nofollow" />
      <ShopHeader shop={shop} compact />
      <main className="track">{body}</main>
      <ShopFooter shop={shop} />
    </div>
  )
}
