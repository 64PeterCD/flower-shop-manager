import { formatPrice } from './format.js'
import { whenText } from './pickupTime.js'

export const telLink = (phone) => `tel:${phone}`

// Mở khung chat Zalo với số điện thoại (trên điện thoại có cài Zalo thì mở app).
export const zaloLink = (phone) => `https://zalo.me/${phone}`

// Chép chữ vào bộ nhớ tạm. Trang mở qua http://IP-nội-bộ không có navigator.clipboard nên có cách dự phòng.
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // thử cách dự phòng bên dưới
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

// Tin nhắn khách gửi qua Zalo / Messenger sau khi đặt: đủ mọi thứ để shop làm hoa mà không cần mở web.
export function orderMessage(order) {
  const lines = [`Chào shop, mình vừa đặt hoa trên web, mã đơn ${order.code}:`]
  for (const item of order.items) {
    lines.push(`- ${item.quantity} × ${item.productName} (${item.optionName})`)
  }
  if (order.budget) {
    const extra = [order.occasion, `khoảng ${formatPrice(order.budget)}`, order.colorPreference].filter(Boolean).join(', ')
    lines.push(`- Nhờ shop làm theo ý: ${extra}`)
  }
  if (order.itemsTotal > 0) lines.push(`Tạm tính: ${formatPrice(order.itemsTotal)}`)
  const how = order.fulfillment === 'Delivery' ? `Giao tới ${order.address}` : 'Tới shop lấy'
  lines.push(`Nhận: ${how}, ${whenText(order)}`)
  if (order.receiverName || order.receiverPhone) lines.push(`Người nhận: ${[order.receiverName, order.receiverPhone].filter(Boolean).join(' - ')}`)
  if (order.cardMessage) lines.push(`Lời trên thiệp: ${order.cardMessage}`)
  if (order.bannerText) lines.push(`Chữ băng rôn: ${order.bannerText}`)
  if (order.note) lines.push(`Ghi chú: ${order.note}`)
  lines.push(`Người đặt: ${order.customerName} - ${order.phone}`)
  return lines.join('\n')
}
