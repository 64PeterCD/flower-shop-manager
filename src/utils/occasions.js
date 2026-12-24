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

// Nhãn trên ảnh mẫu (ShopRules.Badges bên API).
export const BADGES = [
  { value: 'ban-chay', label: 'Bán chạy' },
  { value: 'moi', label: 'Mới' },
]

export const badgeLabel = (badge) => BADGES.find((item) => item.value === badge)?.label ?? null

// Giá hiện trên thẻ: một cách bán thì ghi giá, nhiều cách bán thì "Từ ...".
export const hasManyPrices = (product) => product.options.length > 1

// Mẫu đưa lên dải nổi bật ở trang chủ: mẫu chủ shop gắn nhãn đứng trước (bán chạy rồi tới mới).
// Gắn nhãn chưa tới 4 mẫu thì thêm mỗi nhóm một mẫu có ảnh cho dải đủ dài.
export function featuredProducts(categories) {
  const usable = (product) => product.imageUrl && !product.isSoldOut
  const all = categories.flatMap((group) => group.products).filter(usable)
  const tagged = BADGES.flatMap((badge) => all.filter((product) => product.badge === badge.value))
  if (tagged.length >= 4) return tagged
  const fill = categories.map((group) => group.products.find((product) => usable(product) && !tagged.includes(product))).filter(Boolean)
  return [...tagged, ...fill]
}

// Mỗi dịp tặng một ảnh đại diện, cố không lặp lại cùng một mẫu giữa các dịp.
export function occasionCovers(occasions, products) {
  const used = new Set()
  return occasions.map((occasion) => {
    const matches = products.filter((product) => product.imageUrl && product.occasions?.includes(occasion))
    const pick = matches.find((product) => !used.has(product.id)) ?? matches[0] ?? null
    if (pick) used.add(pick.id)
    return { occasion, product: pick }
  })
}
