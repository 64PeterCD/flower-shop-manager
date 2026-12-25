import Emoji from '../../components/Emoji.jsx'
import { shopHighlights } from '../../utils/policy.js'

// Icon màu theo nội dung từng dòng cam kết (chủ shop tự viết nên phải đoán theo chữ). Dòng nào khớp trước thì lấy.
const RULES = [
  [/giao|ship|tận nơi/, 'motor-scooter'],
  [/thiệp|lời chúc/, 'love-letter'],
  [/quà|tặng kèm/, 'wrapped-gift'],
  [/ảnh|chụp/, 'camera-with-flash'],
  [/gọi|zalo|xác nhận|tư vấn/, 'telephone-receiver'],
  [/tài khoản|online|đặt trước/, 'mobile-phone'],
  [/giá|tiền|thanh toán|cọc/, 'label'],
  [/đổi|hoàn|bảo đảm|cam kết/, 'shield'],
  [/nhanh|giờ|phút|đúng hẹn/, 'alarm-clock'],
  [/tại shop|tại tiệm|tới lấy|cửa hàng/, 'shopping-bags'],
  [/tươi|hoa/, 'tulip'],
]

function emojiFor(text) {
  const lower = text.toLowerCase()
  return RULES.find(([words]) => words.test(lower))?.[1] ?? 'sparkles'
}

// variant: 'strip' = dải ngang dưới ảnh đầu trang; 'box' = khung nhỏ trong trang mẫu hoa.
export default function Highlights({ shop, variant = 'strip' }) {
  const items = shopHighlights(shop)
  const list = (
    <ul className="promise__list">
      {items.map((text) => (
        <li key={text}>
          <span className="promise__icon">
            <Emoji name={emojiFor(text)} size={variant === 'box' ? 22 : 26} />
          </span>
          {text}
        </li>
      ))}
    </ul>
  )
  return variant === 'strip' ? <section className="promise" aria-label="Cam kết của shop">{list}</section> : <div className="promise promise--box">{list}</div>
}
