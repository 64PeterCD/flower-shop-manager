import Icon from '../../components/Icon.jsx'
import Photo from '../../components/Photo.jsx'
import { featuredProducts } from '../../utils/occasions.js'
import RatingBadge from './RatingBadge.jsx'

// Ảnh bìa trang chủ: một ảnh lớn, tên shop (hoặc câu theo mùa chủ shop tự đặt) in trên dải băng đỏ chữ vàng
// như băng rôn trên kệ hoa, và đúng một nút. Chủ shop đổi ảnh và chữ ở Quản lý › Shop › Trang chủ;
// chưa đặt ảnh bìa thì lấy ảnh của một mẫu nổi bật.
export default function Cover({ shop, categories, onBrowse }) {
  const photo = shop.heroImageUrl ?? featuredProducts(categories)[0]?.imageUrl ?? null
  const text = shop.heroText ?? shop.tagline
  const occasion = shop.heroOccasion

  return (
    <section className={`cover ${photo ? '' : 'cover--plain'}`} aria-labelledby="cover-title">
      {/* Ảnh và băng tên là một khối: trên điện thoại khối này vừa khít màn hình đầu */}
      <div className="cover__first">
        {photo && (
          <div className="cover__photo">
            <Photo src={photo} eager maxWidth={1600} sizes="(min-width: 900px) 58vw, 100vw" />
          </div>
        )}
        <div className="cover__banner">
          <h1 id="cover-title" className="cover__title">
            {shop.heroTitle ?? shop.name}
          </h1>
          {text && <p className="cover__text">{text}</p>}
          <button type="button" className="btn cover__cta" onClick={() => onBrowse(occasion)}>
            {occasion ? `Xem hoa ${occasion.toLowerCase()}` : 'Xem mẫu và giá'}
          </button>
        </div>
      </div>
      <div className="cover__facts">
        <RatingBadge shop={shop} tone="dark" />
        {shop.address && (
          <p className="cover__address">
            <Icon name="pin" size={18} />
            <span>
              {shop.address}
              {shop.mapUrl && (
                <>
                  {' '}
                  <a href={shop.mapUrl} target="_blank" rel="noreferrer">
                    Chỉ đường
                  </a>
                </>
              )}
            </span>
          </p>
        )}
      </div>
    </section>
  )
}
