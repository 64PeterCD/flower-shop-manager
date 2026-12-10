// Giờ nhận hoa theo thời gian thực (24 giờ). Cùng quy tắc với API (ShopRules).
import { formatDate, friendlyDate } from './format.js'

export const ASAP = 'Càng sớm càng tốt'
export const AT_SHOP = 'Tại quầy'
export const LATE_GRACE_MINUTES = 10 // chọn giờ rồi mới điền xong thông tin thì vẫn gửi được

export const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
export const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

export const minutesOfDay = (date) => date.getHours() * 60 + date.getMinutes()

const clock = (minutes) => `${HOURS[Math.floor(minutes / 60)]}:${String(minutes % 60).padStart(2, '0')}`

export const timeText = (date) => clock(minutesOfDay(date))

// "14:30" đã trôi qua chưa, so với giờ hiện tại của máy.
export function timePassed(time, now) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes < minutesOfDay(now) - LATE_GRACE_MINUTES
}

// Nút chọn nhanh "30 phút nữa"...: làm tròn lên 5 phút, bỏ nút nào đã sang ngày mai.
export function quickTimes(now) {
  return [
    { label: '30 phút nữa', add: 30 },
    { label: '1 giờ nữa', add: 60 },
    { label: '2 giờ nữa', add: 120 },
  ]
    .map(({ label, add }) => ({ label, minutes: Math.ceil((minutesOfDay(now) + add) / 5) * 5 }))
    .filter((item) => item.minutes < 24 * 60)
    .map(({ label, minutes }) => ({ label, time: clock(minutes) }))
}

// Dòng mô tả giờ nhận trên trang đã gửi đơn và tin nhắn Zalo.
export function whenText({ fulfillment, deliveryDate, deliverySlot }) {
  if (fulfillment === 'AtShop') return 'Lấy ngay tại quầy'
  if (deliverySlot === ASAP) return `${ASAP} (${friendlyDate(deliveryDate).toLowerCase()}, ${formatDate(deliveryDate)})`
  return `${deliverySlot} ${formatDate(deliveryDate)}`
}
