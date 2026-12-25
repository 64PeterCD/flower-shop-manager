import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import PhotoLink from '../../components/PhotoLink.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import QuantityStepper from '../../components/QuantityStepper.jsx'
import { badgeLabel, chooseLabel, onSale, salePercent } from '../../utils/occasions.js'
import PriceTag from './PriceTag.jsx'

// Một mẫu trên lưới bảng giá: ảnh lớn, tên, giá (nằm bên trái, không bị nút nổi che), nút chọn.
// Mẫu chỉ có một cách bán thì chọn ngay trên thẻ; nhiều cách bán thì mở trang mẫu để chọn.
// linkable = false ở chế độ đưa khách xem tại quầy (không rời trang).
export default function FlowerCard({ product, canOrder, cart, linkable = true }) {
  const soldOut = product.isSoldOut
  const single = product.options.length === 1 ? product.options[0] : null
  const quantity = single ? cart.quantityOf(single.id) : 0
  const picked = product.options.reduce((sum, option) => sum + cart.quantityOf(option.id), 0)
  const href = `/mau/${product.id}`
  // Mức giảm lớn nhất trong các cách bán, ghi lên ảnh khi mẫu chưa có nhãn Bán chạy / Mới.
  const off = Math.max(0, ...product.options.filter(onSale).map(salePercent))

  const top = (
    <>
      <div className="fcard__photo">
        <ProductImage product={product} sizes="(min-width: 1000px) 260px, (min-width: 720px) 31vw, 46vw" />
        {soldOut ? (
          <span className="badge badge--out">Tạm hết</span>
        ) : (
          (product.badge && <span className={`badge badge--${product.badge}`}>{badgeLabel(product.badge)}</span>) ||
          (off > 0 && <span className="badge badge--sale">Giảm {off}%</span>)
        )}
        {picked > 0 && <span className="fcard__count">Đã chọn {picked}</span>}
      </div>
      <h3 className="fcard__name">{product.name}</h3>
    </>
  )

  return (
    <li className={`fcard ${soldOut ? 'fcard--out' : ''}`}>
      {linkable ? (
        <PhotoLink to={href} className="fcard__link">
          {top}
        </PhotoLink>
      ) : (
        <div className="fcard__link">{top}</div>
      )}

      <ul className="fcard__prices">
        {product.options.map((option) => (
          <li key={option.id}>
            <PriceTag option={option} />
            <span>{option.name}</span>
          </li>
        ))}
      </ul>

      {canOrder && !soldOut && (
        <div className="fcard__action">
          {single ? (
            quantity > 0 ? (
              <QuantityStepper value={quantity} label={`${product.name} (${single.name})`} onChange={(value) => cart.setQuantity(single.id, value)} />
            ) : (
              <button type="button" className="btn btn--primary btn--sm btn--block" onClick={() => cart.add(single.id)}>
                <Icon name="plus" size={18} /> Chọn mẫu này
              </button>
            )
          ) : (
            <Link to={href} className="btn btn--outline btn--sm btn--block">
              {chooseLabel(product.options)}
            </Link>
          )}
        </div>
      )}
    </li>
  )
}
