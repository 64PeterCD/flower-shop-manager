import { useRef, useState } from 'react'
import { assetUrl, getErrorMessage } from '../../api/client.js'
import { deleteOrder, setReadyPhoto, updateOrder } from '../../api/orders.js'
import { uploadImage } from '../../api/products.js'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { copyText, telLink, zaloLink } from '../../utils/contact.js'
import { formatDateTime, formatPhone, formatPrice } from '../../utils/format.js'
import { resizeImage } from '../../utils/image.js'
import { trackUrl } from '../../utils/myOrders.js'
import { photoUrl } from '../../utils/photo.js'
import { ago, timing } from '../../utils/orderQueue.js'
import { ACTIVE_STATUSES, nextStep, statusLabel, statusTone } from '../../utils/orderStatus.js'

const HOW = {
  AtShop: { icon: 'flower', label: 'Mua tại quầy' },
  Pickup: { icon: 'store', label: 'Khách tới lấy' },
  Delivery: { icon: 'truck', label: 'Giao tận nơi' },
}

// Một đơn trong hàng đợi. Mặt thẻ chỉ có thứ cần để làm hoa (giờ, món, khách, chữ băng rôn);
// địa chỉ, lời thiệp, ghi chú và các nút ít dùng nằm trong "Chi tiết".
// Đơn đang làm có thêm dòng chụp ảnh hoa làm xong: khách xem ảnh trên trang theo dõi đơn trước khi shop giao.
export default function OrderCard({ order, position, now, open, onToggle, onChanged }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editingNote, setEditingNote] = useState(false)
  const [shopNote, setShopNote] = useState(order.shopNote ?? '')
  // Số tiền thật thu: null = không đang sửa; paying = đang sửa vì vừa bấm "Đã nhận tiền".
  const [amount, setAmount] = useState(null)
  const [paying, setPaying] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [linkCopied, setLinkCopied] = useState(null)
  const photoInput = useRef(null)
  const expected = order.finalAmount ?? order.itemsTotal + (order.budget ?? 0)

  const delivery = order.fulfillment === 'Delivery'
  const atShop = order.fulfillment === 'AtShop'
  const active = ACTIVE_STATUSES.includes(order.status)
  const step = nextStep(order.status, order.fulfillment)
  const when = timing(order, now)
  const how = HOW[order.fulfillment]
  const custom = [order.occasion, order.budget && `khoảng ${formatPrice(order.budget)}`, order.colorPreference].filter(Boolean).join(' · ')
  const flags = [order.cardMessage && 'có ghi thiệp', order.note && 'khách có dặn', order.shopNote && 'shop có ghi chú'].filter(Boolean)
  const detailsId = `don-${order.id}`
  // Khách đứng ở quầy thì thấy hoa tận mắt; đơn mới chưa nhận làm thì chưa có gì để chụp.
  const photoRow = !atShop && (order.readyPhotoUrl || ['Preparing', 'Ready', 'Completed'].includes(order.status))
  const trackLink = trackUrl(order.trackingToken)
  const trackMessage = `Shop gửi bạn link xem đơn ${order.code}, có ảnh hoa khi làm xong: ${trackLink}`

  async function save(changes) {
    setBusy(true)
    setError('')
    try {
      await updateOrder(order.id, {
        status: order.status,
        deliveryDate: order.deliveryDate,
        deliverySlot: order.deliverySlot,
        address: order.address,
        shopNote: order.shopNote,
        isPaid: order.isPaid,
        ...changes,
      })
      setAmount(null)
      setBusy(false)
      onChanged()
    } catch (failure) {
      setError(getErrorMessage(failure))
      setBusy(false)
    }
  }

  // Chụp / chọn ảnh hoa làm xong: thu nhỏ, tải lên rồi gắn vào đơn. Khách thấy ngay trên trang theo dõi.
  async function pickPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPhotoBusy(true)
    setError('')
    try {
      const url = await uploadImage(await resizeImage(file))
      await setReadyPhoto(order.id, url)
      onChanged()
    } catch (failure) {
      setError(getErrorMessage(failure))
    }
    setPhotoBusy(false)
  }

  async function removePhoto() {
    if (!window.confirm('Gỡ ảnh hoa này? Khách sẽ không còn thấy ảnh trên trang theo dõi đơn.')) return
    setPhotoBusy(true)
    setError('')
    try {
      await setReadyPhoto(order.id, null)
      onChanged()
    } catch (failure) {
      setError(getErrorMessage(failure))
    }
    setPhotoBusy(false)
  }

  function editAmount(forPayment) {
    setPaying(forPayment)
    setAmount(expected > 0 ? String(expected) : '')
  }

  // Đơn làm theo ý (hoặc chưa có giá) thì hỏi số tiền trước khi đánh dấu đã thu.
  const pay = () => (order.finalAmount == null && (order.budget || order.itemsTotal === 0) ? editAmount(true) : save({ isPaid: true }))

  function advance() {
    if (atShop && !order.isPaid && !window.confirm('Đơn này chưa đánh dấu đã thu tiền. Vẫn chuyển sang Xong?')) return
    save({ status: step.status })
  }

  async function remove() {
    if (!window.confirm(`Xóa hẳn đơn ${order.code}? Không lấy lại được.`)) return
    setBusy(true)
    try {
      await deleteOrder(order.id)
      onChanged()
    } catch (failure) {
      setError(getErrorMessage(failure))
      setBusy(false)
    }
  }

  return (
    <li className={`order order--${order.status.toLowerCase()} ${active ? `order--${when.tone}` : ''}`}>
      <div className="order__head">
        {position && (
          <span className="order__position" aria-label={`Làm thứ ${position}`}>
            {position}
          </span>
        )}
        <div className="order__time">
          <strong>{when.main}</strong>
          <span>{when.day === 'Hôm nay' || when.day === 'Ngày mai' ? `${when.day} ${when.date}` : when.day}</span>
        </div>
        <div className="order__state">
          {active && <span className={`order__left order__left--${when.tone}`}>{when.left}</span>}
          <StatusBadge label={statusLabel(order.status, order.fulfillment)} tone={statusTone[order.status]} />
          {order.status !== 'Cancelled' && <StatusBadge label={order.isPaid ? 'Đã thu tiền' : 'Chưa thu tiền'} tone={order.isPaid ? 'ok' : 'bad'} />}
        </div>
      </div>

      <p className="order__sent">
        <Icon name="clock" size={16} />
        Đặt lúc {formatDateTime(order.createdAt)} ({ago(order.createdAt, now)}) · {order.code}
      </p>

      <ul className="order__items">
        {order.items.map((item, index) => (
          <li key={index}>
            <span>
              <strong>{item.quantity} ×</strong> {item.productName} <small>({item.optionName})</small>
            </span>
            <span>{formatPrice(item.lineTotal)}</span>
          </li>
        ))}
        {custom && (
          <li className="order__custom">
            <span>
              <strong>Làm theo ý:</strong> {custom}
            </span>
          </li>
        )}
        {order.items.length > 1 && (
          <li className="order__total">
            <span>Tạm tính</span>
            <strong>{formatPrice(order.itemsTotal)}</strong>
          </li>
        )}
      </ul>

      {order.finalAmount != null && (
        <p className="order__final">
          Số tiền thu: <strong>{formatPrice(order.finalAmount)}</strong>
        </p>
      )}

      {order.bannerText && (
        <blockquote className="order__card-msg order__card-msg--banner">
          <span>Chữ băng rôn</span>
          {order.bannerText}
        </blockquote>
      )}

      {photoRow && (
        <div className="order__photo">
          <input ref={photoInput} type="file" accept="image/*" className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={pickPhoto} />
          {order.readyPhotoUrl ? (
            <>
              <a href={assetUrl(order.readyPhotoUrl)} target="_blank" rel="noreferrer" className="order__photo-thumb" aria-label="Mở ảnh hoa đã chụp">
                <img src={photoUrl(order.readyPhotoUrl, 320)} alt="" loading="lazy" />
              </a>
              <p>
                <strong>Đã có ảnh hoa làm xong.</strong> Khách xem được trên trang theo dõi đơn.
                <span className="order__photo-actions">
                  <button type="button" className="link-button" disabled={photoBusy} onClick={() => photoInput.current?.click()}>
                    {photoBusy ? 'Đang tải ảnh...' : 'Đổi ảnh'}
                  </button>
                  <button type="button" className="link-button link-button--danger" disabled={photoBusy} onClick={removePhoto}>
                    Gỡ ảnh
                  </button>
                </span>
              </p>
            </>
          ) : (
            <button type="button" className="btn btn--light btn--sm" disabled={photoBusy} onClick={() => photoInput.current?.click()}>
              <Icon name="camera" size={18} /> {photoBusy ? 'Đang tải ảnh...' : 'Chụp ảnh hoa làm xong cho khách xem'}
            </button>
          )}
        </div>
      )}

      <div className="order__who">
        <div>
          <p className="order__how">
            <Icon name={how.icon} size={18} /> {how.label} · <strong>{order.customerName}</strong>
          </p>
          {delivery && <p className="order__address">{order.address}</p>}
          {flags.length > 0 && !open && <p className="order__flags">{flags.join(' · ')}</p>}
        </div>
        {order.phone && (
          <a className="round-button" href={telLink(order.phone)} aria-label={`Gọi ${order.customerName}`}>
            <Icon name="phone" size={20} />
          </a>
        )}
      </div>

      {open && (
        <div className="order__details" id={detailsId}>
          {order.phone && (
            <p className="order__line">
              <Icon name="phone" size={18} /> <a href={telLink(order.phone)}>{formatPhone(order.phone)}</a>
              {' · '}
              <a href={zaloLink(order.phone)} target="_blank" rel="noreferrer">
                Nhắn Zalo
              </a>
            </p>
          )}
          {(order.receiverName || order.receiverPhone) && (
            <p className="order__line">
              <Icon name="gift" size={18} /> Người nhận: {order.receiverName ?? 'chưa ghi tên'}
              {order.receiverPhone && (
                <>
                  {' · '}
                  <a href={telLink(order.receiverPhone)}>{formatPhone(order.receiverPhone)}</a>
                </>
              )}
            </p>
          )}
          {order.cardMessage && (
            <blockquote className="order__card-msg">
              <span>Ghi thiệp</span>
              {order.cardMessage}
            </blockquote>
          )}
          {order.note && (
            <p className="order__line">
              <strong>Khách dặn:</strong> {order.note}
            </p>
          )}
          {editingNote ? (
            <div className="order__shopnote">
              <label htmlFor={`ghi-chu-${order.id}`}>Ghi chú của shop (khách không thấy)</label>
              <textarea id={`ghi-chu-${order.id}`} rows={2} maxLength={500} value={shopNote} onChange={(event) => setShopNote(event.target.value)} />
              <div className="order__shopnote-actions">
                <button type="button" className="btn btn--dark btn--sm" disabled={busy} onClick={() => save({ shopNote })}>
                  Lưu ghi chú
                </button>
                <button type="button" className="link-button" onClick={() => setEditingNote(false)}>
                  Thôi
                </button>
              </div>
            </div>
          ) : (
            order.shopNote && (
              <p className="order__line order__line--shop">
                <strong>Shop ghi:</strong> {order.shopNote}
              </p>
            )
          )}
          {!atShop && order.status !== 'Cancelled' && (
            <div className="order__track">
              <p>
                <Icon name="link" size={18} /> <strong>Link theo dõi đơn cho khách</strong>
              </p>
              <div className="order__track-actions">
                <button type="button" className="btn btn--light btn--sm" onClick={() => copyText(trackMessage).then(setLinkCopied)}>
                  <Icon name="copy" size={18} /> Chép tin nhắn có link
                </button>
                {order.phone && (
                  <a href={zaloLink(order.phone)} target="_blank" rel="noreferrer" className="btn btn--light btn--sm" onClick={() => copyText(trackMessage).then(setLinkCopied)}>
                    <Icon name="chat" size={18} /> Chép rồi mở Zalo khách
                  </a>
                )}
                <a href={trackLink} target="_blank" rel="noreferrer" className="link-button">
                  Xem trang khách thấy
                </a>
              </div>
              {linkCopied !== null && (
                <p className="order__track-copied" role="status">
                  {linkCopied ? 'Đã chép. Mở khung chat với khách, dán vào rồi gửi.' : `Máy không cho chép tự động. Link: ${trackLink}`}
                </p>
              )}
            </div>
          )}
          <div className="order__more">
            {order.status !== 'Cancelled' && (
              <button type="button" className="link-button" onClick={() => editAmount(false)}>
                Sửa số tiền
              </button>
            )}
            {!editingNote && (
              <button type="button" className="link-button" onClick={() => setEditingNote(true)}>
                {order.shopNote ? 'Sửa ghi chú' : 'Thêm ghi chú'}
              </button>
            )}
            {order.isPaid && (
              <button type="button" className="link-button" disabled={busy} onClick={() => save({ isPaid: false })}>
                Bỏ đánh dấu đã thu
              </button>
            )}
            {active && (
              <button
                type="button"
                className="link-button link-button--danger"
                disabled={busy}
                onClick={() => window.confirm(`Hủy đơn ${order.code} của ${order.customerName}?`) && save({ status: 'Cancelled' })}
              >
                Hủy đơn
              </button>
            )}
            {order.status === 'Cancelled' && (
              <>
                <button type="button" className="link-button" disabled={busy} onClick={() => save({ status: 'New' })}>
                  Mở lại đơn
                </button>
                <button type="button" className="link-button link-button--danger" disabled={busy} onClick={remove}>
                  Xóa hẳn
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {amount !== null && (
        <div className="order__shopnote">
          <label htmlFor={`tien-${order.id}`}>Số tiền thật thu (để trống là theo bảng giá)</label>
          <MoneyInput id={`tien-${order.id}`} value={amount} onChange={setAmount} />
          <div className="order__shopnote-actions">
            <button type="button" className="btn btn--dark btn--sm" disabled={busy} onClick={() => save({ finalAmount: Number(amount), ...(paying && { isPaid: true }) })}>
              {paying ? 'Lưu và đã nhận tiền' : 'Lưu số tiền'}
            </button>
            <button type="button" className="link-button" onClick={() => setAmount(null)}>
              Thôi
            </button>
          </div>
        </div>
      )}

      <div className="order__actions">
        {step && (
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={advance}>
            <Icon name="check" size={18} /> {step.label}
          </button>
        )}
        {!order.isPaid && order.status !== 'Cancelled' && (
          <button type="button" className="btn btn--dark btn--sm" disabled={busy} onClick={pay}>
            Đã nhận tiền
          </button>
        )}
        <button type="button" className="btn btn--light btn--sm order__toggle" aria-expanded={open} aria-controls={open ? detailsId : undefined} onClick={onToggle}>
          {open ? 'Thu gọn' : 'Chi tiết'}
        </button>
      </div>
    </li>
  )
}
