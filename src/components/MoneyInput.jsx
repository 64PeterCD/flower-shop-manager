import { groupDigits, toDigits } from '../utils/format.js'

// Ô nhập tiền đồng: bàn phím số trên điện thoại, tự chấm phần nghìn. `value` là chuỗi chữ số ("12000").
export default function MoneyInput({ value, onChange, ...props }) {
  return (
    <span className="money">
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={groupDigits(value)}
        onChange={(event) => onChange(toDigits(event.target.value))}
      />
      <span className="money__unit" aria-hidden="true">
        đ
      </span>
    </span>
  )
}
