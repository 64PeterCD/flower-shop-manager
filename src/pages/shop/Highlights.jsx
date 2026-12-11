import Icon from '../../components/Icon.jsx'
import { shopHighlights } from '../../utils/policy.js'

// Biểu tượng theo nội dung từng dòng cam kết.
function iconFor(text) {
  const lower = text.toLowerCase()
  if (lower.includes('giao')) return 'truck'
  if (lower.includes('thiệp') || lower.includes('quà')) return 'gift'
  if (lower.includes('gọi') || lower.includes('zalo') || lower.includes('xác nhận')) return 'phone'
  if (lower.includes('tươi') || lower.includes('hoa')) return 'flower'
  if (lower.includes('tiền') || lower.includes('giá')) return 'shield'
  return 'check'
}

// variant: 'strip' = dải ngang dưới ảnh đầu trang; 'box' = khung nhỏ trong trang mẫu hoa.
export default function Highlights({ shop, variant = 'strip' }) {
  const items = shopHighlights(shop)
  const list = (
    <ul className="promise__list">
      {items.map((text) => (
        <li key={text}>
          <span className="promise__icon">
            <Icon name={iconFor(text)} size={variant === 'box' ? 18 : 20} />
          </span>
          {text}
        </li>
      ))}
    </ul>
  )
  return variant === 'strip' ? <section className="promise" aria-label="Cam kết của shop">{list}</section> : <div className="promise promise--box">{list}</div>
}
