import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { deleteOrder, getOrders, updateOrder } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { telLink, zaloLink } from '../../utils/contact.js'
import { formatDate, formatDateTime, formatPhone, formatPrice, friendlyDate, todayIso } from '../../utils/format.js'
import { ACTIVE_STATUSES, nextStep, statusLabel, statusTone } from '../../utils/orderStatus.js'

const FILTERS = [
  { key: 'active', label: 'Cần làm' },
  { key: 'New', label: 'Đơn mới' },
  { key: 'Preparing', label: 'Đang làm' },
  { key: 'Ready', label: 'Đang giao / chờ lấy' },
  { key: 'Completed', label: 'Xong' },
  { key: 'Cancelled', label: 'Đã hủy' },
]

// Gom đơn theo ngày nhận; đơn đang làm xếp ngày gần trước, đơn đã xong / hủy xếp mới trước.
function groupByDay(orders, ascending) {
  const sorted = [...orders].sort((a, b) => {
    const key = `${a.deliveryDate} ${a.deliverySlot}`.localeCompare(`${b.deliveryDate} ${b.deliverySlot}`)
    return ascending ? key : -key
  })
  const groups = []
  for (const order of sorted) {
    const last = groups.at(-1)
    if (last?.date === order.deliveryDate) last.orders.push(order)
    else groups.push({ date: order.deliveryDate, orders: [order] })
  }
  return groups
}

// Đơn khách gửi từ bảng giá. Mỗi thẻ có nút gọi / Zalo cho khách và một nút chính để sang bước tiếp theo.
export default function Orders() {
  const { newCount, refreshNewOrders } = useOutletContext()
  usePageTitle('Đơn hàng', newCount > 0 ? `(${newCount})` : '')
  const [filter, setFilter] = useState('active')
  // Có đơn mới (số đếm đổi) thì tự tải lại danh sách.
  const { data, loading, error, reload } = useApi(() => getOrders(filter === 'active' ? {} : { status: filter }), [filter, newCount])

  const active = filter === 'active'
  const orders = (data ?? []).filter((order) => !active || ACTIVE_STATUSES.includes(order.status))
  const working = active || ACTIVE_STATUSES.includes(filter)
  const groups = groupByDay(orders, working)
  const today = todayIso()

  function changed() {
    reload()
    refreshNewOrders()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Đơn hàng</h1>
          <p className="page-head__sub">Khách gửi đơn từ bảng giá online. Gọi hoặc nhắn Zalo để chốt rồi bấm nút xanh khi xong từng bước.</p>
        </div>
        <button type="button" className="btn btn--light btn--sm" onClick={changed}>
          <Icon name="refresh" size={18} /> Tải lại
        </button>
      </div>

      <div className="chips owner-filters" role="group" aria-label="Lọc theo trạng thái">
        {FILTERS.map((item) => (
          <button key={item.key} type="button" className="chip chip--small" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>
            {item.label}
            {item.key === 'New' && newCount > 0 && <span className="count-badge">{newCount}</span>}
          </button>
        ))}
      </div>

      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {data && error && <p className="notice notice--warn">{error}</p>}

      {data && orders.length === 0 && (
        <div className="empty">
          <p>{active ? 'Chưa có đơn nào cần làm.' : 'Không có đơn nào ở mục này.'}</p>
          {active && <p className="muted">Gửi link bảng giá qua Zalo / Facebook để khách đặt (xem mục Shop).</p>}
        </div>
      )}

      {groups.map((group) => {
        const late = working && group.date < today
        return (
          <section key={group.date} className="day-group" aria-label={formatDate(group.date)}>
            <h2 className={`day-group__title ${late ? 'day-group__title--late' : ''}`}>
              {friendlyDate(group.date)} <span>{formatDate(group.date)}</span>
              {late && <StatusBadge label="Trễ hẹn" tone="bad" />}
            </h2>
            <ul className="orders">
              {group.orders.map((order) => (
                <OrderCard key={`${order.id}-${order.updatedAt}`} order={order} onChanged={changed} />
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function OrderCard({ order, onChanged }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editingNote, setEditingNote] = useState(false)
  const [shopNote, setShopNote] = useState(order.shopNote ?? '')

  const delivery = order.fulfillment === 'Delivery'
  const step = nextStep(order.status, order.fulfillment)
  const hasCustom = order.budget || order.occasion || order.colorPreference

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
        ...changes,
      })
      onChanged()
    } catch (failure) {
      setError(getErrorMessage(failure))
      setBusy(false)
    }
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
    <li className={`order order--${order.status.toLowerCase()}`}>
      <div className="order__top">
        <span className="order__code">{order.code}</span>
        <StatusBadge label={statusLabel(order.status, order.fulfillment)} tone={statusTone[order.status]} />
        <span className="order__sent">Gửi lúc {formatDateTime(order.createdAt)}</span>
      </div>

      <p className="order__when">
        <Icon name={delivery ? 'truck' : 'store'} size={20} />
        <strong>{order.deliverySlot}</strong>
        <span>{delivery ? 'Giao tận nơi' : 'Khách tới lấy'}</span>
      </p>
      {delivery && (
        <p className="order__line">
          <Icon name="pin" size={18} /> {order.address}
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

      <div className="order__who">
        <div>
          <strong>{order.customerName}</strong>
          <a href={telLink(order.phone)}>{formatPhone(order.phone)}</a>
        </div>
        <div className="order__contact">
          <a className="round-button" href={telLink(order.phone)} aria-label={`Gọi ${order.customerName}`}>
            <Icon name="phone" size={20} />
          </a>
          <a className="round-button round-button--zalo" href={zaloLink(order.phone)} target="_blank" rel="noreferrer" aria-label={`Nhắn Zalo ${order.customerName}`}>
            <Icon name="chat" size={20} />
          </a>
        </div>
      </div>

      {order.items.length > 0 && (
        <ul className="order__items">
          {order.items.map((item, index) => (
            <li key={index}>
              <span>
                <strong>{item.quantity} ×</strong> {item.productName} <small>({item.optionName})</small>
              </span>
              <span>{formatPrice(item.lineTotal)}</span>
            </li>
          ))}
          <li className="order__total">
            <span>Tạm tính theo bảng giá</span>
            <strong>{formatPrice(order.itemsTotal)}</strong>
          </li>
        </ul>
      )}
      {hasCustom && (
        <p className="order__custom">
          <strong>Làm theo ý:</strong> {[order.occasion, order.budget && `khoảng ${formatPrice(order.budget)}`, order.colorPreference].filter(Boolean).join(' · ')}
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
      ) : order.shopNote ? (
        <p className="order__line order__line--shop">
          <strong>Shop ghi:</strong> {order.shopNote}{' '}
          <button type="button" className="link-button" onClick={() => setEditingNote(true)}>
            Sửa
          </button>
        </p>
      ) : null}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      <div className="order__actions">
        {step && (
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => save({ status: step.status })}>
            <Icon name="check" size={18} /> {step.label}
          </button>
        )}
        {!editingNote && !order.shopNote && order.status !== 'Cancelled' && (
          <button type="button" className="btn btn--light btn--sm" onClick={() => setEditingNote(true)}>
            <Icon name="edit" size={16} /> Ghi chú
          </button>
        )}
        {ACTIVE_STATUSES.includes(order.status) && (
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
            <button type="button" className="btn btn--light btn--sm" disabled={busy} onClick={() => save({ status: 'New' })}>
              Mở lại đơn
            </button>
            <button type="button" className="link-button link-button--danger" disabled={busy} onClick={remove}>
              Xóa hẳn
            </button>
          </>
        )}
      </div>
    </li>
  )
}
