import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import Photo from '../../components/Photo.jsx'
import { occasionCovers, occasionIcon } from '../../utils/occasions.js'

// Hàng ô chọn dịp tặng ngay dưới ảnh bìa: mỗi dịp một ảnh mẫu trong khung vòm, bấm là lọc bảng giá theo dịp đó.
export default function OccasionTiles({ occasions, products, active, canOrder, onPick }) {
  if (occasions.length < 2) return null
  const tiles = occasionCovers(occasions, products)

  return (
    <section className="tiles" aria-labelledby="tiles-title">
      <h2 id="tiles-title" className="tiles__title">
        Bạn tặng hoa dịp nào?
      </h2>
      <ul className="tiles__row">
        {tiles.map(({ occasion, product }) => (
          <li key={occasion}>
            <button type="button" className="tile" aria-pressed={active === occasion} onClick={() => onPick(occasion)}>
              <span className="tile__photo">
                {product ? <Photo src={product.imageUrl} maxWidth={320} sizes="120px" /> : <Icon name={occasionIcon(occasion)} size={30} />}
              </span>
              {occasion}
            </button>
          </li>
        ))}
        {canOrder && (
          <li>
            <Link to="/dat-hoa?theo-y=1" className="tile tile--custom">
              <span className="tile__photo">
                <Icon name="scissors" size={30} />
              </span>
              Làm theo ý
            </Link>
          </li>
        )}
      </ul>
    </section>
  )
}
