import { formatPrice } from '../../utils/format.js'
import { onSale, salePercent } from '../../utils/occasions.js'

// Giá một cách bán. Đang giảm thì thêm giá cũ gạch ngang; percent = true ghi thêm "Giảm 15%" (chỗ rộng mới dùng).
// prefix: "Từ " khi mẫu có nhiều cách bán.
export default function PriceTag({ option, prefix = '', percent = false }) {
  const sale = onSale(option)
  return (
    <>
      <strong className="price">
        {prefix}
        {formatPrice(option.price)}
      </strong>
      {sale && (
        <>
          <s className="price-was">
            <span className="visually-hidden">Giá cũ </span>
            {formatPrice(option.originalPrice)}
          </s>
          {percent && <span className="price-off">Giảm {salePercent(option)}%</span>}
        </>
      )}
    </>
  )
}
