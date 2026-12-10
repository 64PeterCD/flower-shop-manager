// Xếp hàng đơn cho chủ shop: đơn nào phải làm trước thì nằm trên. Thuần tính toán, không gọi API.
import { addDaysIso, formatDate, friendlyDate } from './format.js'
import { ASAP } from './pickupTime.js'

export const SOON_MINUTES = 120 // đơn hẹn trong 2 giờ tới coi là "sắp tới giờ"

const dayOf = (date) => date.toLocaleDateString('sv-SE')

// Mốc thời gian phải xong. Mua tại quầy / "càng sớm càng tốt": tính từ lúc khách đặt (ai đặt trước làm trước).
export function dueAt(order) {
  const time = /^(\d{2}):(\d{2})/.exec(order.deliverySlot) // "21:30", hoặc khung giờ cũ "08:00 – 10:00"
  if (time) return new Date(`${order.deliveryDate}T${time[1]}:${time[2]}:00`)
  const created = new Date(order.createdAt)
  return dayOf(created) === order.deliveryDate ? created : new Date(`${order.deliveryDate}T00:00:00`)
}

const isTimed = (order) => order.fulfillment !== 'AtShop' && order.deliverySlot !== ASAP

export const minutesBetween = (from, to) => Math.floor((to - from) / 60_000)

// "5 phút", "2 giờ 10 phút", "3 ngày"
export function duration(minutes) {
  if (minutes < 60) return `${minutes} phút`
  if (minutes < 24 * 60) {
    const rest = minutes % 60
    return rest ? `${Math.floor(minutes / 60)} giờ ${rest} phút` : `${minutes / 60} giờ`
  }
  return `${Math.floor(minutes / (24 * 60))} ngày`
}

export function ago(value, now) {
  const minutes = minutesBetween(new Date(value), now)
  return minutes < 1 ? 'vừa xong' : `${duration(minutes)} trước`
}

// Nhóm ưu tiên, theo đúng thứ tự hiện trên màn hình.
export const QUEUE_GROUPS = [
  { key: 'counter', title: 'Khách đang chờ ở quầy', tone: 'bad' },
  { key: 'late', title: 'Trễ giờ', tone: 'bad' },
  { key: 'soon', title: 'Làm ngay', hint: 'khách cần gấp hoặc còn dưới 2 giờ', tone: 'warn' },
  { key: 'today', title: 'Còn lại hôm nay', tone: 'info' },
  { key: 'tomorrow', title: 'Ngày mai', tone: 'info' },
  { key: 'later', title: 'Những ngày sau', tone: 'info' },
]

export function queueKey(order, now) {
  const today = dayOf(now)
  if (order.deliveryDate < today) return 'late'
  if (order.fulfillment === 'AtShop') return 'counter'
  const due = dueAt(order)
  if (isTimed(order) && due < now) return 'late'
  if (order.deliveryDate === today) {
    return !isTimed(order) || minutesBetween(now, due) <= SOON_MINUTES ? 'soon' : 'today'
  }
  return order.deliveryDate === addDaysIso(today, 1) ? 'tomorrow' : 'later'
}

const byDue = (a, b) => dueAt(a) - dueAt(b) || a.id - b.id

// [{ key, title, tone, orders }] đã bỏ nhóm trống; mỗi đơn kèm số thứ tự cần làm (1, 2, 3...).
export function buildQueue(orders, now) {
  let position = 0
  return QUEUE_GROUPS.map((group) => ({
    ...group,
    orders: orders
      .filter((order) => queueKey(order, now) === group.key)
      .sort(byDue)
      .map((order) => ({ order, position: ++position })),
  })).filter((group) => group.orders.length > 0)
}

// Đơn đã làm xong chờ giao / lấy: cũng xếp giờ hẹn gần trước.
export const sortByDue = (orders) => [...orders].sort(byDue)

// Giờ hiện to trên thẻ đơn, ngày (nếu không phải hôm nay) và dòng đếm ngược.
export function timing(order, now) {
  const today = dayOf(now)
  const due = dueAt(order)
  const atShop = order.fulfillment === 'AtShop'
  const main = atShop ? 'Tại quầy' : order.deliverySlot === ASAP ? 'Gấp' : order.deliverySlot.slice(0, 5)
  const day = order.deliveryDate === today ? 'Hôm nay' : `${friendlyDate(order.deliveryDate)}`
  const date = formatDate(order.deliveryDate).slice(0, 5)

  if (!isTimed(order)) {
    const waited = Math.max(0, minutesBetween(new Date(order.createdAt), now))
    return { main, day, date, left: waited < 1 ? 'vừa đặt' : `chờ ${duration(waited)}`, tone: waited >= 30 || order.deliveryDate < today ? 'bad' : 'warn' }
  }
  const minutes = minutesBetween(now, due)
  if (minutes < 0) return { main, day, date, left: `trễ ${duration(-minutes)}`, tone: 'bad' }
  return { main, day, date, left: `còn ${duration(minutes)}`, tone: minutes <= SOON_MINUTES ? 'warn' : 'info' }
}
