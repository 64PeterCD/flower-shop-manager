// 450000 -> "450.000đ"
export function formatPrice(value) {
  return `${value.toLocaleString('vi-VN')}đ`
}

// "2026-10-27" -> "27/10/2026"
export function formatDate(isoDate) {
  return isoDate.slice(0, 10).split('-').reverse().join('/')
}

// Hôm nay "YYYY-MM-DD" theo giờ máy (toISOString sẽ lệch múi giờ).
export function todayIso() {
  return new Date().toLocaleDateString('sv-SE')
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
