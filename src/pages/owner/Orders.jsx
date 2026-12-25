import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { getOrders } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import useApi from '../../hooks/useApi.js'
import useNow from '../../hooks/useNow.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, friendlyDate, todayIso } from '../../utils/format.js'
import { buildQueue, queueKey, sortByDue } from '../../utils/orderQueue.js'
import DayFilter from './DayFilter.jsx'
import OrderCard from './OrderCard.jsx'
import { PushReminder } from './PushCard.jsx'

const TABS = [
  { key: 'todo', label: 'Cần làm', statuses: ['New', 'Preparing'] },
  { key: 'ready', label: 'Chờ giao / lấy', statuses: ['Ready'] },
  { key: 'done', label: 'Xong', statuses: ['Completed'] },
  { key: 'cancelled', label: 'Đã hủy', statuses: ['Cancelled'] },
]

const TYPE_FILTERS = [
  { key: 'all', label: 'Mọi cách nhận', match: () => true },
  { key: 'AtShop', label: 'Mua tại quầy', match: (order) => order.fulfillment === 'AtShop' },
  { key: 'Pickup', label: 'Khách tới lấy', match: (order) => order.fulfillment === 'Pickup' },
  { key: 'Delivery', label: 'Giao tận nơi', match: (order) => order.fulfillment === 'Delivery' },
]

// "Đặng Thị Thông" gõ "thong" hay "dang" đều tìm được.
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()

const searchText = (order) =>
  plain([order.code, order.customerName, order.phone, order.address, order.receiverName, ...order.items.map((item) => item.productName)].filter(Boolean).join(' '))

// Đơn đã xong / hủy: mới nhất trước, gom theo ngày nhận.
function groupByDay(orders) {
  const groups = []
  for (const order of sortByDue(orders).reverse()) {
    const last = groups[groups.length - 1]
    if (last?.key === order.deliveryDate) last.orders.push({ order })
    else groups.push({ key: order.deliveryDate, title: friendlyDate(order.deliveryDate), hint: formatDate(order.deliveryDate), orders: [{ order }] })
  }
  return groups
}

// Đơn khách gửi từ bảng giá. Tab "Cần làm" là một hàng đợi: làm từ trên xuống.
export default function Orders() {
  const { newCount, refreshNewOrders } = useOutletContext()
  usePageTitle('Đơn hàng', newCount > 0 ? `(${newCount})` : '')
  const now = useNow(15_000)
  const [tab, setTab] = useState('todo')
  const [day, setDay] = useState(null) // null = mọi ngày
  const [type, setType] = useState('all')
  const [unpaidOnly, setUnpaidOnly] = useState(false)
  const [params] = useSearchParams()
  const focusCode = params.get('don') // mở từ thông báo đơn mới: /quan-ly?don=HOA-1023
  const [query, setQuery] = useState(() => focusCode ?? '')
  const [openIds, setOpenIds] = useState(() => new Set())
  // Có đơn mới (số đếm đổi) thì tự tải lại danh sách.
  const { data, loading, error, reload } = useApi(getOrders, [newCount])

  // Bấm thông báo "Đơn mới HOA-1023": chuyển tới đúng mục, tìm sẵn mã đơn và mở đơn đó.
  const [focused, setFocused] = useState(null)
  if (focusCode && data && focused !== focusCode) {
    setFocused(focusCode)
    setQuery(focusCode)
    const target = data.find((order) => order.code === focusCode)
    if (target) {
      setTab(TABS.find((item) => item.statuses.includes(target.status))?.key ?? 'todo')
      setOpenIds(new Set([target.id]))
    }
  }

  // Máy khác (hoặc nhân viên) đổi trạng thái thì một phút sau màn hình này cũng đúng.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), 60_000)
    return () => clearInterval(timer)
  }, [reload])

  const today = todayIso()
  const all = data ?? []
  const current = TABS.find((item) => item.key === tab)
  const typeFilter = TYPE_FILTERS.find((item) => item.key === type)
  const words = plain(query.trim())
  const filtering = day !== null || type !== 'all' || unpaidOnly || words !== ''

  // Đơn đang chờ làm / giao: "Hôm nay" gồm cả đơn trễ từ hôm trước.
  const past = tab === 'done' || tab === 'cancelled'
  const onDay = (order, iso) => (!past && iso === today ? order.deliveryDate <= today : order.deliveryDate === iso)
  const countOn = (iso) => all.filter((order) => current.statuses.includes(order.status) && onDay(order, iso)).length

  const orders = all.filter(
    (order) =>
      current.statuses.includes(order.status) &&
      (day === null || onDay(order, day)) &&
      typeFilter.match(order) &&
      (!unpaidOnly || !order.isPaid) &&
      (!words || searchText(order).includes(words)),
  )

  const groups =
    tab === 'todo'
      ? buildQueue(orders, now)
      : tab === 'ready'
        ? orders.length > 0
          ? [{ key: 'ready', title: 'Đã làm xong', hint: 'giờ hẹn gần nhất ở trên', orders: sortByDue(orders).map((order) => ({ order })) }]
          : []
        : groupByDay(orders)

  // Đếm nhanh việc gấp, tính trên toàn bộ đơn cần làm (không phụ thuộc bộ lọc).
  const todo = all.filter((order) => TABS[0].statuses.includes(order.status))
  const urgent = ['counter', 'late', 'soon'].map((key) => todo.filter((order) => queueKey(order, now) === key).length)
  const summary = [urgent[0] && `${urgent[0]} khách chờ ở quầy`, urgent[1] && `${urgent[1]} đơn trễ giờ`, urgent[2] && `${urgent[2]} đơn cần làm ngay`].filter(Boolean)

  function changed() {
    reload()
    refreshNewOrders()
  }

  function toggleOpen(id) {
    setOpenIds((ids) => {
      const next = new Set(ids)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  function clearFilters() {
    setDay(null)
    setType('all')
    setUnpaidOnly(false)
    setQuery('')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Đơn hàng</h1>
          <p className="page-head__sub" role="status">
            {!data ? 'Đang tải đơn...' : summary.length > 0 ? summary.join(' · ') : 'Không có đơn nào đang gấp.'}
          </p>
        </div>
        <button type="button" className="btn btn--light btn--sm" onClick={changed}>
          <Icon name="refresh" size={18} /> Tải lại
        </button>
      </div>

      <PushReminder />

      <div className="order-tabs" role="group" aria-label="Lọc theo trạng thái">
        {TABS.map((item) => {
          const count = all.filter((order) => item.statuses.includes(order.status)).length
          return (
            <button key={item.key} type="button" className="order-tabs__item" aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>
              <strong>{data ? count : '–'}</strong>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="order-filters">
        <div className="menu-search">
          <Icon name="search" size={20} />
          <input type="search" aria-label="Tìm đơn" placeholder="Tìm tên, số điện thoại, mã đơn, tên hoa..." value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <DayFilter value={day} onChange={setDay} countOn={countOn} past={past} />
        <div className="order-filters__row">
          <select aria-label="Cách nhận" className={type !== 'all' ? 'is-on' : ''} value={type} onChange={(event) => setType(event.target.value)}>
            {TYPE_FILTERS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
          <button type="button" className="chip chip--small" aria-pressed={unpaidOnly} onClick={() => setUnpaidOnly((value) => !value)}>
            Chưa thu tiền
          </button>
          {filtering && (
            <button type="button" className="link-button" onClick={clearFilters}>
              Bỏ lọc
            </button>
          )}
        </div>
      </div>

      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />

      {data && orders.length === 0 && (
        <div className="empty">
          <p>{filtering ? 'Không có đơn nào khớp bộ lọc.' : tab === 'todo' ? 'Chưa có đơn nào cần làm.' : 'Không có đơn nào ở mục này.'}</p>
          {!filtering && tab === 'todo' && <p className="muted">Gửi link bảng giá qua Zalo / Facebook để khách đặt (xem mục Shop).</p>}
        </div>
      )}

      {groups.map((group) => (
        <section key={group.key} className="queue" aria-label={group.title}>
          <h2 className={`queue__title ${group.tone ? `queue__title--${group.tone}` : ''}`}>
            {group.title} <b>{group.orders.length}</b>
            {group.hint && <span>{group.hint}</span>}
          </h2>
          <ul className="orders">
            {group.orders.map(({ order, position }) => (
              <OrderCard
                key={`${order.id}-${order.updatedAt}`}
                order={order}
                position={position}
                now={now}
                open={openIds.has(order.id)}
                onToggle={() => toggleOpen(order.id)}
                onChanged={changed}
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
