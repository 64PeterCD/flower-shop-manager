// 450000 -> "450.000đ"
export function formatPrice(value) {
  return `${Number(value).toLocaleString('vi-VN')}đ`
}

// "2026-10-27" -> "27/10/2026"
export function formatDate(isoDate) {
  return isoDate.slice(0, 10).split('-').reverse().join('/')
}

// "2026-12-05T08:30:00Z" -> "15:30 05/12/2026" theo giờ máy (24 giờ)
export function formatDateTime(value) {
  const date = new Date(value)
  const time = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
  return `${time} ${formatDate(date.toLocaleDateString('sv-SE'))}`
}

// "2026-12-05T08:30:00Z" -> "15:30" nếu là hôm nay, còn lại "05/12"
export function formatShortTime(value) {
  const date = new Date(value)
  if (date.toLocaleDateString('sv-SE') === todayIso()) {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
  return formatDate(date.toLocaleDateString('sv-SE')).slice(0, 5)
}

// Hôm nay "YYYY-MM-DD" theo giờ máy (toISOString sẽ lệch múi giờ).
export function todayIso() {
  return new Date().toLocaleDateString('sv-SE')
}

export function addDaysIso(iso, days) {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('sv-SE')
}

// "2026-12-06" -> "Hôm nay" / "Ngày mai" / "T7 06/12"
export function friendlyDate(iso) {
  const today = todayIso()
  if (iso === today) return 'Hôm nay'
  if (iso === addDaysIso(today, 1)) return 'Ngày mai'
  const weekday = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(`${iso}T00:00:00`).getDay()]
  return `${weekday} ${formatDate(iso).slice(0, 5)}`
}

// Tự chèn dấu "/" khi gõ ngày: "05122026" -> "05/12/2026"; gõ "5/" thành "05/".
export function maskDate(text) {
  const typed = text.replace(/[^\d/]/g, '').replace(/^(\d)\//, '0$1/').replace(/^(\d{2})\/(\d)\//, '$1/0$2/')
  const digits = typed.replace(/\//g, '').slice(0, 8)
  let out = digits.slice(0, 2)
  if (digits.length > 2) out += `/${digits.slice(2, 4)}`
  if (digits.length > 4) out += `/${digits.slice(4)}`
  if (typed.endsWith('/') && (digits.length === 2 || digits.length === 4)) out += '/'
  return out
}

// "05/12/2026" -> "2026-12-05"; trả null nếu không phải ngày có thật.
export function isoFromVn(text) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim())
  if (!match) return null
  const [day, month, year] = match.slice(1).map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date.toISOString().slice(0, 10)
}

// Ô nhập tiền: giữ chuỗi chữ số "12000", hiển thị "12.000".
export function toDigits(text) {
  return text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9)
}

export function groupDigits(digits) {
  return digits ? Number(digits).toLocaleString('vi-VN') : ''
}

// "0901234567" -> "0901 234 567" cho dễ đọc
export function formatPhone(phone) {
  if (!phone) return ''
  return phone.length === 10 ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone
}

// Lãi so với giá nhập: (12000, 7000) -> 71
export function marginPercent(price, cost) {
  if (!cost || cost <= 0) return null
  return Math.round(((price - cost) / cost) * 100)
}
