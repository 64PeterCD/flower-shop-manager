import Icon from '../../components/Icon.jsx'
import QuantityStepper from '../../components/QuantityStepper.jsx'
import PriceTag from './PriceTag.jsx'

// Các cách bán của một mẫu (cành, bó 10 cành...) kèm giá và nút chọn số lượng.
export default function OptionList({ product, canOrder, cart, className = '' }) {
  const soldOut = product.isSoldOut
  return (
    <ul className={`options ${className}`}>
      {product.options.map((option) => {
        const quantity = cart.quantityOf(option.id)
        const label = `${product.name} (${option.name})`
        return (
          <li key={option.id} className={`option ${quantity > 0 ? 'option--picked' : ''}`}>
            <span className="option__name">{option.name}</span>
            <span className="option__leader" aria-hidden="true" />
            <span className="option__price">
              <PriceTag option={option} percent />
            </span>
            {canOrder && !soldOut && (
              <span className="option__control">
                {quantity > 0 ? (
                  <QuantityStepper value={quantity} label={label} onChange={(value) => cart.setQuantity(option.id, value)} />
                ) : (
                  <button type="button" className="option__add" onClick={() => cart.add(option.id)} aria-label={`Chọn ${label}`}>
                    <Icon name="plus" size={20} />
                  </button>
                )}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
