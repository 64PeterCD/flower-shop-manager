import { formatPrice } from '../utils/format.js'

// Giá cũ → giá mới (gạch giá cũ; tăng màu đỏ, giảm màu xanh).
export default function PriceChange({ label, before, after }) {
  if (before === after) {
    return (
      <span className="price-change price-change--same">
        {label} {after == null ? '—' : formatPrice(after)}
      </span>
    )
  }
  const up = before != null && after != null && after > before
  const down = before != null && after != null && after < before
  return (
    <span className={`price-change ${up ? 'price-change--up' : ''} ${down ? 'price-change--down' : ''}`}>
      {label} <s>{before == null ? 'chưa có' : formatPrice(before)}</s> → <strong>{after == null ? 'bỏ trống' : formatPrice(after)}</strong>
    </span>
  )
}
