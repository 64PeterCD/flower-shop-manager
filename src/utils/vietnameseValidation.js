// Thay thông báo kiểm tra ô nhập của trình duyệt (hiện theo ngôn ngữ máy) bằng tiếng Việt.
function message(input) {
  const { validity } = input
  if (validity.valueMissing) return input.type === 'checkbox' ? 'Vui lòng đánh dấu ô này.' : 'Vui lòng điền ô này.'
  if (validity.typeMismatch) return input.type === 'email' ? 'Email chưa đúng dạng.' : 'Giá trị chưa đúng dạng.'
  if (validity.tooShort) return `Cần ít nhất ${input.minLength} ký tự.`
  if (validity.rangeUnderflow) return `Giá trị nhỏ nhất là ${input.min}.`
  if (validity.rangeOverflow) return `Giá trị lớn nhất là ${input.max}.`
  if (validity.stepMismatch || validity.badInput) return 'Vui lòng nhập số hợp lệ.'
  if (validity.patternMismatch) return input.title || 'Giá trị chưa đúng dạng.'
  return ''
}

export function installVietnameseValidation() {
  document.addEventListener(
    'invalid',
    (event) => {
      event.target.setCustomValidity('')
      event.target.setCustomValidity(message(event.target))
    },
    true,
  )
  const reset = (event) => event.target.setCustomValidity?.('')
  document.addEventListener('input', reset, true)
  document.addEventListener('change', reset, true)
}
