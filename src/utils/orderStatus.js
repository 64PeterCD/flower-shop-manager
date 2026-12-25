// Nhãn, màu và bước tiếp theo của đơn. Trạng thái "Ready" đọc khác nhau theo cách nhận hoa.

export function statusLabel(status, fulfillment) {
  switch (status) {
    case 'New':
      return 'Đơn mới'
    case 'Preparing':
      return 'Đang làm'
    case 'Ready':
      return fulfillment === 'Delivery' ? 'Đang giao' : 'Chờ khách lấy'
    case 'Completed':
      return 'Xong'
    case 'Cancelled':
      return 'Đã hủy'
    default:
      return status
  }
}

export const statusTone = {
  New: 'info',
  Preparing: 'warn',
  Ready: 'warn',
  Completed: 'ok',
  Cancelled: 'bad',
}

// Nút chính trên thẻ đơn: bấm một lần là sang bước sau.
export function nextStep(status, fulfillment) {
  // Khách đứng chờ ở quầy: một lần bấm là xong.
  if (fulfillment === 'AtShop') {
    return ACTIVE_STATUSES.includes(status) ? { status: 'Completed', label: 'Đã đưa hoa cho khách' } : null
  }
  switch (status) {
    case 'New':
      return { status: 'Preparing', label: 'Nhận làm' }
    case 'Preparing':
      return fulfillment === 'Delivery'
        ? { status: 'Ready', label: 'Làm xong, đi giao' }
        : { status: 'Ready', label: 'Làm xong, chờ khách lấy' }
    case 'Ready':
      return { status: 'Completed', label: fulfillment === 'Delivery' ? 'Đã giao xong' : 'Khách đã lấy' }
    default:
      return null
  }
}

export const ACTIVE_STATUSES = ['New', 'Preparing', 'Ready']

// ---------- Trang theo dõi đơn của khách ----------

// Câu chính trên trang theo dõi: đơn đang ở đâu, nói theo cách khách hiểu.
// emoji: icon màu đi kèm (components/Emoji.jsx).
export function trackHeadline(order) {
  const delivery = order.fulfillment === 'Delivery'
  switch (order.status) {
    case 'New':
      return { emoji: 'memo', title: 'Shop đã nhận được đơn', note: 'Shop sẽ gọi hoặc nhắn Zalo cho bạn để xác nhận.' }
    case 'Preparing':
      return { emoji: 'scissors', title: 'Shop đang làm hoa cho bạn', note: 'Làm xong shop sẽ chụp ảnh gửi lên trang này.' }
    case 'Ready':
      return delivery
        ? { emoji: 'motor-scooter', title: 'Hoa đang trên đường giao', note: 'Người nhận nhớ để ý điện thoại giúp shop.' }
        : { emoji: 'shopping-bags', title: 'Hoa đã xong, mời bạn tới lấy', note: 'Đọc mã đơn cho shop khi tới lấy.' }
    case 'Completed':
      return { emoji: 'bouquet', title: delivery ? 'Hoa đã giao xong' : 'Bạn đã nhận hoa', note: 'Cảm ơn bạn đã đặt hoa.' }
    case 'Cancelled':
      return { emoji: 'cross-mark', title: 'Đơn này đã hủy', note: 'Muốn đặt lại hoặc hỏi thêm, bạn gọi hoặc nhắn shop nhé.' }
    default:
      return { emoji: 'bouquet', title: 'Đơn của bạn', note: '' }
  }
}

// Bốn bước của một đơn, theo thứ tự. state: 'done' (đã qua), 'now' (đang ở đây), 'todo' (chưa tới).
// at: giờ bước đó xong (đơn cũ có thể không có giờ).
export function trackSteps(order) {
  const delivery = order.fulfillment === 'Delivery'
  const reached = { New: 0, Preparing: 1, Ready: 2, Completed: 3 }[order.status] ?? 0
  const steps = [
    { done: 'Đã gửi đơn', at: order.createdAt },
    { done: 'Shop đã nhận làm', now: 'Chờ shop xác nhận', todo: 'Shop nhận làm', at: order.acceptedAt },
    { done: 'Hoa đã làm xong', now: 'Đang làm hoa', todo: 'Làm hoa', at: order.readyAt },
    delivery
      ? { done: 'Đã giao hoa', now: 'Đang giao tới nơi', todo: 'Giao hoa', at: order.completedAt }
      : { done: 'Bạn đã nhận hoa', now: 'Chờ bạn tới lấy', todo: 'Bạn tới lấy hoa', at: order.completedAt },
  ]
  return steps.map((step, index) => {
    const state = index <= reached ? 'done' : index === reached + 1 ? 'now' : 'todo'
    return { state, label: step[state], at: state === 'done' ? step.at : null }
  })
}
