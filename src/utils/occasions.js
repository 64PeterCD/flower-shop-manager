// Dịp tặng gắn cho từng mẫu hoa, để khách lọc "hoa sinh nhật", "hoa khai trương"...
// Phải giống ShopRules.GiftOccasions bên API (server kiểm tra lại khi lưu).
export const GIFT_OCCASIONS = ['Sinh nhật', 'Kỷ niệm', 'Tặng người yêu', 'Khai trương', 'Tốt nghiệp', 'Cưới hỏi', 'Chia buồn']

// Icon màu của từng dịp (tên file trong src/assets/emoji, vẽ bằng components/Emoji.jsx).
// Chia buồn dùng bông cúc trắng, là hoa tang quen thuộc.
const EMOJI = {
  'Sinh nhật': 'birthday-cake',
  'Kỷ niệm': 'heart-with-ribbon',
  'Tặng người yêu': 'rose',
  'Khai trương': 'party-popper',
  'Tốt nghiệp': 'graduation-cap',
  'Cưới hỏi': 'ring',
  'Chia buồn': 'blossom',
}

export const occasionEmoji = (occasion) => EMOJI[occasion] ?? 'bouquet'

// Chữ trên nút của mẫu có nhiều cách bán, ghi theo đúng đơn vị của mẫu đó:
// cành + bó -> "Chọn cành hoặc bó"; kệ 2 tầng + kệ 3 tầng -> "Chọn loại kệ"; ba đơn vị trở lên hoặc chữ quá dài -> "Chọn cách mua".
export function chooseLabel(options) {
  const units = [...new Set(options.map((option) => option.unit?.trim().toLowerCase()).filter(Boolean))]
  const one = units[0] === 'cái' ? 'Chọn loại' : `Chọn loại ${units[0]}`
  const label = units.length === 1 ? one : units.length === 2 ? `Chọn ${units[0]} hoặc ${units[1]}` : ''
  return label && label.length <= 18 ? label : 'Chọn cách mua'
}

// Giá thấp nhất của một mẫu (để ghi "từ ...").
export const lowestPrice = (product) => Math.min(...product.options.map((option) => option.price))

// Cách bán rẻ nhất của một mẫu (giá ghi trên thẻ, kèm giá cũ nếu đang giảm).
export const cheapestOption = (product) => product.options.reduce((best, option) => (option.price < best.price ? option : best))

// Đang giảm giá: chủ shop có ghi giá cũ cao hơn giá bán.
export const onSale = (option) => option.originalPrice > option.price

export const salePercent = (option) => Math.max(1, Math.round((1 - option.price / option.originalPrice) * 100))

// Tầm giá để khách lọc. Hai đầu đều tính (mẫu 500.000đ nằm ở cả "300 đến 500" và "500 đến 1 triệu").
// Mẫu nhiều cách bán thì khớp khi có ít nhất một cách bán nằm trong tầm.
export const PRICE_BANDS = [
  { value: 'duoi-300', label: 'Dưới 300k', min: 0, max: 299999 },
  { value: '300-500', label: '300k đến 500k', min: 300000, max: 500000 },
  { value: '500-1000', label: '500k đến 1 triệu', min: 500000, max: 1000000 },
  { value: 'tren-1000', label: 'Trên 1 triệu', min: 1000001, max: Infinity },
]

export const SALE_FILTER = 'giam'

export function matchesPrice(product, filter) {
  if (!filter) return true
  if (filter === SALE_FILTER) return product.options.some(onSale)
  const band = PRICE_BANDS.find((item) => item.value === filter)
  return !band || product.options.some((option) => option.price >= band.min && option.price <= band.max)
}

// Các lựa chọn lọc giá có ít nhất một mẫu; chỉ còn một lựa chọn thì lọc không giúp gì nên trả về rỗng.
export function priceFilters(products) {
  const bands = PRICE_BANDS.filter((band) => products.some((product) => matchesPrice(product, band.value)))
  const sale = products.some((product) => product.options.some(onSale)) ? [{ value: SALE_FILTER, label: 'Đang giảm giá' }] : []
  return bands.length > 1 || sale.length > 0 ? [...bands, ...sale] : []
}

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
