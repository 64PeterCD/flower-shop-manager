import Photo from '../../components/Photo.jsx'
import PhotoLink from '../../components/PhotoLink.jsx'
import { badgeLabel, cheapestOption, featuredProducts, hasManyPrices } from '../../utils/occasions.js'
import PriceTag from './PriceTag.jsx'

// Dải mẫu nổi bật kéo ngang: các mẫu chủ shop gắn nhãn "Bán chạy" / "Mới".
// Bảng giá ít mẫu (dải này gần như lặp lại cả bảng) thì không hiện.
export default function FeaturedStrip({ categories }) {
  const featured = featuredProducts(categories)
  const total = categories.reduce((sum, group) => sum + group.products.length, 0)
  if (featured.length < 2 || featured.length >= total) return null

  return (
    <section className="strip" aria-labelledby="strip-title">
      <h2 id="strip-title" className="strip__title">
        Mẫu nổi bật
      </h2>
      <ul className="strip__row">
        {featured.map((product) => (
          <li key={product.id}>
            <PhotoLink to={`/mau/${product.id}`} className="strip-card">
              <span className="strip-card__photo">
                <Photo src={product.imageUrl} sizes="(min-width: 720px) 250px, 60vw" />
                {product.badge && <span className={`badge badge--${product.badge}`}>{badgeLabel(product.badge)}</span>}
              </span>
              <span className="strip-card__name">{product.name}</span>
              <span className="strip-card__price">
                <PriceTag option={cheapestOption(product)} prefix={hasManyPrices(product) ? 'Từ ' : ''} />
              </span>
            </PhotoLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
