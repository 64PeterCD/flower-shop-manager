// Dịp tặng gắn cho từng mẫu hoa, để khách lọc "hoa sinh nhật", "hoa khai trương"...
// Phải giống ShopRules.GiftOccasions bên API (server kiểm tra lại khi lưu).
export const GIFT_OCCASIONS = ['Sinh nhật', 'Kỷ niệm', 'Tặng người yêu', 'Khai trương', 'Tốt nghiệp', 'Cưới hỏi', 'Chia buồn']

const ICONS = {
  'Sinh nhật': 'gift',
  'Kỷ niệm': 'calendar',
  'Tặng người yêu': 'heart',
  'Khai trương': 'store',
  'Tốt nghiệp': 'sun',
  'Cưới hỏi': 'flower',
  'Chia buồn': 'leaf',
}

export const occasionIcon = (occasion) => ICONS[occasion] ?? 'flower'

// Giá thấp nhất của một mẫu (để ghi "từ ...").
export const lowestPrice = (product) => Math.min(...product.options.map((option) => option.price))

// Tìm mẫu theo id trong bảng giá, kèm nhóm của nó.
export function findProduct(menu, productId) {
  for (const category of menu?.categories ?? []) {
    const product = category.products.find((item) => String(item.id) === String(productId))
    if (product) return { product, category }
  }
  return null
}
