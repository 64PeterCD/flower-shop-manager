import { useRef } from 'react'
import { isoFromVn, maskDate } from '../utils/format.js'
import Icon from './Icon.jsx'

// Ô ngày kiểu Việt Nam (dd/mm/yyyy). Ô date mặc định của trình duyệt hiện theo ngôn ngữ máy
// (máy tiếng Anh ra mm/dd/yyyy) nên chỉ mượn bảng lịch của nó, còn chữ hiển thị là ô riêng.
export default function DateField({ value, onChange, min, max, ...props }) {
  const picker = useRef(null)

  return (
    <span className="date-field">
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder="dd/mm/yyyy"
        value={value}
        onChange={(event) => onChange(maskDate(event.target.value))}
      />
      <button
        type="button"
        className="date-field__button"
        aria-label="Chọn trên lịch"
        onClick={() => picker.current?.showPicker?.()}
      >
        <Icon name="calendar" size={20} />
      </button>
      <input
        ref={picker}
        type="date"
        className="date-field__picker"
        tabIndex={-1}
        aria-hidden="true"
        min={min}
        max={max}
        value={isoFromVn(value) ?? ''}
        onChange={(event) => event.target.value && onChange(event.target.value.split('-').reverse().join('/'))}
      />
    </span>
  )
}
