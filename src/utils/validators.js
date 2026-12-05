// Kiểm tra dữ liệu phía trình duyệt. Quy tắc khớp với API (API vẫn kiểm tra lại vì không thể tin dữ liệu từ client).

// "0901 234 567", "+84 901 234 567" -> "0901234567"; không hợp lệ thì null.
export function normalizePhone(value) {
  let digits = (value ?? '').replace(/[\s.\-()]/g, '')
  if (digits.startsWith('+84')) digits = `0${digits.slice(3)}`
  else if (digits.startsWith('84') && digits.length === 11) digits = `0${digits.slice(2)}`
  return /^0\d{9,10}$/.test(digits) ? digits : null
}

export function validatePhone(value, label = 'số điện thoại') {
  if (!value?.trim()) return `Vui lòng nhập ${label}.`
  if (!normalizePhone(value)) return 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).'
  return ''
}

export const PASSWORD_MIN = 6

export function validateNewPassword(value) {
  if (!value) return 'Vui lòng nhập mật khẩu mới.'
  if (value.length < PASSWORD_MIN || value.length > 100) return `Mật khẩu cần từ ${PASSWORD_MIN} đến 100 ký tự.`
  return ''
}

// Bỏ các lỗi rỗng để dễ kiểm tra "form có hợp lệ không": Object.keys(errors).length === 0
export function compactErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}
