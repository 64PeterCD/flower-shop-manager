import { formatDate, formatPrice } from './format.js'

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

// Tin nhắn khách gửi kèm qua Zalo sau khi đặt, để shop đọc là hiểu ngay.
export function orderMessage(order) {
  const lines = [`Chào shop, mình vừa gửi đơn ${order.code} trên bảng giá online.`]
  for (const item of order.items) {
    lines.push(`- ${item.quantity} × ${item.productName} (${item.optionName})`)
  }
  if (order.budget) {
    const extra = [order.occasion, `khoảng ${formatPrice(order.budget)}`, order.colorPreference].filter(Boolean).join(', ')
    lines.push(`- Nhờ shop làm theo ý: ${extra}`)
  }
  if (order.itemsTotal > 0) lines.push(`Tạm tính: ${formatPrice(order.itemsTotal)}`)
  const how = order.fulfillment === 'Delivery' ? `Giao tới ${order.address}` : 'Lấy tại shop'
  lines.push(`Nhận: ${how}, ${formatDate(order.deliveryDate)}, ${order.deliverySlot}`)
  lines.push(`Tên: ${order.customerName} - ${order.phone}`)
  return lines.join('\n')
}
