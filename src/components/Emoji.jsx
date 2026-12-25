// Icon màu vẽ sẵn (Fluent Emoji của Microsoft, giấy phép MIT; xem src/assets/emoji/README.md).
// Dùng ở chỗ cần bắt mắt: dịp tặng, cam kết của shop, trạng thái đơn. Icon nằm trong nút bấm vẫn là nét mảnh ở Icon.jsx.
// Là file hình chứ không phải emoji của máy, nên điện thoại nào cũng thấy giống nhau.
// Cỡ nhỏ dùng bản phẳng (nhẹ, nằm sẵn trong mã nên hiện ngay); từ 40px dùng bản có bóng đổ.
const collect = (files) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]))
const FLAT = collect(import.meta.glob('../assets/emoji/flat/*.svg', { eager: true, query: '?url', import: 'default' }))
const RICH = collect(import.meta.glob('../assets/emoji/color/*.svg', { eager: true, query: '?url', import: 'default' }))

export default function Emoji({ name, size = 22, className = '' }) {
  const src = (size >= 40 ? (RICH[name] ?? FLAT[name]) : (FLAT[name] ?? RICH[name])) ?? FLAT.bouquet
  // Hình chỉ để trang trí, chữ bên cạnh đã nói đủ nên máy đọc màn hình bỏ qua.
  return <img className={`emoji ${className}`} src={src} width={size} height={size} alt="" aria-hidden="true" draggable="false" decoding="async" />
}
