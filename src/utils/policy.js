import { formatPhone } from './format.js'

// Chính sách của shop: chủ shop tự viết ở Quản lý › Shop; để trống thì khách thấy bản mẫu này.
// Cách viết: dòng bắt đầu bằng "## " là tiêu đề, "- " là một ý, dòng khác là đoạn văn.
export function defaultPolicy(shop) {
  const phone = shop?.phone ? formatPhone(shop.phone) : 'số điện thoại của shop'
  const pickup = shop?.address ? `- Nhận tại shop: ${shop.address}.` : '- Nhận tại shop: hỏi shop địa chỉ khi xác nhận đơn.'
  const delivery = shop?.deliveryEnabled
    ? '- Giao tận nơi: phí giao và giờ giao được báo khi shop gọi xác nhận đơn.'
    : '- Hiện shop chỉ nhận hoa tại tiệm; cần giao xin gọi hỏi trước.'

  return `## Đặt hoa và xác nhận
- Bạn đặt hoa trên trang này không cần tài khoản. Sau khi nhận đơn, shop gọi hoặc nhắn Zalo để xác nhận mẫu, giá và giờ nhận.
- Shop chỉ bắt đầu làm hoa sau khi đã xác nhận với bạn.
- Hoa tươi theo mùa nên màu hoặc hoa phụ có thể khác ảnh một chút. Nếu cần đổi nhiều, shop báo trước khi làm.

## Giá và thanh toán
- Giá trên bảng giá có thể đổi theo đợt hoa về. Giá chốt là giá shop báo khi xác nhận.
- Bạn có thể trả tiền mặt khi nhận hoa hoặc chuyển khoản. Khi chuyển khoản, ghi đúng mã đơn trong nội dung để shop đối chiếu.
- Đơn lớn hoặc đặt trước nhiều ngày, shop có thể xin đặt cọc và sẽ nói rõ khi gọi xác nhận.

## Nhận và giao hoa
${pickup}
${delivery}
- Nếu người nhận vắng mặt hoặc sai địa chỉ, shop gọi cho bạn để hẹn lại.

## Đổi hoa
- Hoa bị dập, héo hoặc sai mẫu đã chốt: báo shop ngay trong ngày nhận, kèm ảnh chụp. Shop xem và làm lại hoặc hoàn tiền phần bị lỗi.
- Hoa là hàng tươi nên không đổi trả khi đã nhận đúng mẫu.

## Bảo mật thông tin
- Shop chỉ dùng tên, số điện thoại, địa chỉ và lời nhắn bạn ghi để làm và giao đơn.
- Shop không bán hay chia sẻ thông tin của bạn, trừ người giao hoa cần địa chỉ và số điện thoại người nhận.
- Có thắc mắc về thông tin của bạn, gọi hoặc nhắn shop qua ${phone}.`
}

// Chữ chính sách -> các khối để vẽ: { type: 'h' | 'p' | 'ul', text, items }
export function parsePolicy(text) {
  const blocks = []
  for (const raw of (text ?? '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('## ')) blocks.push({ type: 'h', text: line.slice(3).trim() })
    else if (line.startsWith('- ')) {
      const last = blocks[blocks.length - 1]
      if (last?.type === 'ul') last.items.push(line.slice(2).trim())
      else blocks.push({ type: 'ul', items: [line.slice(2).trim()] })
    } else blocks.push({ type: 'p', text: line })
  }
  return blocks
}

// Vài dòng cam kết của shop. Chủ shop tự viết (mỗi dòng một ý); chưa viết thì dùng những điều trang này thật sự làm.
export function shopHighlights(shop) {
  const own = (shop?.highlights ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (own.length > 0) return own.slice(0, 4)

  return [
    'Đặt online không cần tài khoản, chưa cần trả tiền trước',
    'Shop gọi hoặc nhắn Zalo xác nhận trước khi làm hoa',
    shop?.deliveryEnabled ? 'Nhận tại shop hoặc giao hoa tận nơi' : 'Nhận hoa tại shop',
  ]
}
