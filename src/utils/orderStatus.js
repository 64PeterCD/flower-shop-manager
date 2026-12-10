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
