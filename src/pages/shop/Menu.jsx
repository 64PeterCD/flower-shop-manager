import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { assetUrl } from '../../api/client.js'
import ApiState from '../../components/ApiState.jsx'
import Bouquet from '../../components/Bouquet.jsx'
import Icon from '../../components/Icon.jsx'
import useAuth from '../../hooks/useAuth.js'
import useCart from '../../hooks/useCart.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { formatDate, formatDateTime } from '../../utils/format.js'
import { GIFT_OCCASIONS, occasionIcon } from '../../utils/occasions.js'
import CartBar from './CartBar.jsx'
import FloatingContact from './FloatingContact.jsx'
import FlowerCard from './FlowerCard.jsx'
import Highlights from './Highlights.jsx'
import RatingBadge from './RatingBadge.jsx'
import ShopFooter from './ShopFooter.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

// Bảng giá cho khách (trang chủ). Không cần tài khoản: chọn mẫu vào giỏ rồi gửi đơn cho shop.
// ?dip=Sinh nhật lọc theo dịp tặng. /?xem=1 là chế độ chủ shop đưa điện thoại cho khách xem tại quầy: chữ to, không có nút đặt.
export default function Menu() {
  usePageTitle('Bảng giá')
  const { menu, savedAt, error, loading, fresh, reload } = useMenu()
  const { isOwner } = useAuth()
  const cart = useCart()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const showMode = searchParams.get('xem') === '1'
  const occasion = searchParams.get('dip') ?? ''
  const [query, setQuery] = useState('')

  const shop = menu?.shop
  const categories = menu?.categories ?? []
  const canOrder = !showMode && shop?.acceptingOrders
  const keyword = query.trim().toLowerCase()
  const allProducts = categories.flatMap((group) => group.products)
  const occasionsInUse = GIFT_OCCASIONS.filter((item) => allProducts.some((product) => product.occasions?.includes(item)))
  const activeOccasion = occasionsInUse.includes(occasion) ? occasion : ''
  const groups = categories
    .map((group) => ({
      ...group,
      products: group.products.filter(
        (product) =>
          `${product.name} ${product.flowers} ${product.description}`.toLowerCase().includes(keyword) &&
          (!activeOccasion || product.occasions?.includes(activeOccasion)),
      ),
    }))
    .filter((group) => group.products.length > 0)
  const { count, total } = cartLines(cart.quantities, menu)
  const cartShown = canOrder && count > 0
  const floating = !showMode && !isOwner

  function jumpTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function pickOccasion(value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set('dip', value)
    else next.delete('dip')
    setSearchParams(next, { replace: true })
  }

  function exitShowMode() {
    if (document.fullscreenElement) document.exitFullscreen?.()
    navigate(isOwner ? '/quan-ly/hoa' : '/', { replace: true })
  }

  return (
    <div className={`shop-page ${showMode ? 'shop-page--show' : ''} ${cartShown ? 'shop-page--with-cart' : ''} ${floating ? 'shop-page--float' : ''}`}>
      {/* Chủ shop đang cầm máy (quản lý hoặc đưa khách xem tại quầy) thì không cần nút gọi / Zalo cho chính mình */}
      <ShopHeader shop={shop} contact={floating ? 'desktop' : false} home={!showMode} compact={showMode}>
        {showMode ? (
          <button type="button" className="shop-head__pill" onClick={exitShowMode}>
            <Icon name="close" size={18} /> Thoát
          </button>
        ) : (
          isOwner && (
            <Link to="/quan-ly" className="shop-head__pill">
              <Icon name="store" size={18} /> Quản lý
            </Link>
          )
        )}
      </ShopHeader>

      {!showMode && shop && <ShopHero shop={shop} categories={categories} canOrder={canOrder} onBrowse={() => jumpTo('bang-gia')} />}
      {!showMode && shop && <Highlights shop={shop} />}

      {menu && groups.length > 0 && (
        <nav className="cat-nav" aria-label="Nhóm hoa">
          <div className="cat-nav__inner">
            {groups.map((group) => (
              <button key={group.id} type="button" className="chip chip--small" onClick={() => jumpTo(`nhom-${group.slug}`)}>
                {group.name}
              </button>
            ))}
          </div>
        </nav>
      )}

      <main className="menu">
        {error && menu && (
          <div className="notice notice--warn" role="status">
            <Icon name="wifiOff" size={20} />
            <p>
              Mạng yếu, đang xem bảng giá đã lưu lúc {formatDateTime(savedAt)}.{' '}
              <button type="button" className="link-button" onClick={reload}>
                Tải lại
              </button>
            </p>
          </div>
        )}
        <ApiState loading={loading && !menu} error={menu ? null : error} onRetry={reload} />

        {shop && !shop.acceptingOrders && !showMode && (
          <div className="notice notice--warn" role="status">
            <Icon name="clock" size={20} />
            <p>
              Shop đang tạm ngưng nhận đơn online. Bạn vẫn xem giá được
              {shop.phone ? <>, muốn đặt hãy gọi <a href={`tel:${shop.phone}`}>{shop.phone}</a></> : ''}.
            </p>
          </div>
        )}

        {menu && (
          <div className="menu__intro" id="bang-gia">
            {showMode ? <h1 className="menu__title">Bảng giá hoa</h1> : <h2 className="menu__title">Bảng giá hoa</h2>}
            <p className="menu__updated">
              {menu.priceUpdatedAt ? `Giá cập nhật ngày ${formatDate(new Date(menu.priceUpdatedAt).toLocaleDateString('sv-SE'))}. ` : ''}
              Giá có thể đổi theo đợt hoa về.{fresh ? '' : ' Đang tải giá mới...'}
            </p>
            {!showMode && (
              <div className="menu-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Tìm hoa theo tên"
                  placeholder="Tìm: hồng, cúc, giỏ, kệ..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {!showMode && occasionsInUse.length > 0 && (
          <div className="occasions">
            <p className="occasions__label" id="dip-label">
              Tặng hoa theo dịp
            </p>
            <div className="occasions__chips" role="group" aria-labelledby="dip-label">
              <button type="button" className="chip chip--small" aria-pressed={!activeOccasion} onClick={() => pickOccasion('')}>
                Tất cả
              </button>
              {occasionsInUse.map((item) => (
                <button key={item} type="button" className="chip chip--small" aria-pressed={activeOccasion === item} onClick={() => pickOccasion(item)}>
                  <Icon name={occasionIcon(item)} size={17} /> {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {groups.map((group) => (
          <section key={group.id} id={`nhom-${group.slug}`} className="menu-group" aria-labelledby={`tieu-de-${group.slug}`}>
            <h2 id={`tieu-de-${group.slug}`} className="ribbon">
              {group.name}
            </h2>
            {group.description && <p className="menu-group__desc">{group.description}</p>}
            <ul className="flower-grid">
              {group.products.map((product) => (
                <FlowerCard key={product.id} product={product} canOrder={canOrder} cart={cart} linkable={!showMode} />
              ))}
            </ul>
          </section>
        ))}

        {menu && groups.length === 0 && (
          <div className="empty">
            <p>{keyword || activeOccasion ? 'Chưa có mẫu nào khớp. Thử chữ khác hoặc bỏ lọc dịp.' : 'Shop chưa đưa hoa lên bảng giá.'}</p>
            {(keyword || activeOccasion) && (
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  setQuery('')
                  pickOccasion('')
                }}
              >
                Xem tất cả mẫu
              </button>
            )}
          </div>
        )}

        {canOrder && menu && (
          <section className="custom-card" aria-labelledby="custom-title">
            <div className="custom-card__art" aria-hidden="true">
              <Bouquet color="#d42a4a" kinds={['rose', 'daisy', 'tulip']} seed={3} />
            </div>
            <div>
              <h2 id="custom-title">Chưa thấy mẫu ưng ý?</h2>
              <p>Cho shop biết dịp tặng, ngân sách và màu bạn thích. Shop làm bó hợp ý rồi gọi xác nhận trước.</p>
              <Link to="/dat-hoa?theo-y=1" className="btn btn--primary btn--sm">
                Nhờ shop làm theo ý
              </Link>
            </div>
          </section>
        )}
      </main>

      {!showMode && <ShopFooter shop={shop} />}
      {/* Thanh giỏ hiện thì nút gọi nằm trong thanh giỏ, không để nút nổi đè lên nút chọn hoa */}
      {floating && !cartShown && <FloatingContact shop={shop} />}
      {cartShown && <CartBar count={count} total={total} shop={floating ? shop : null} />}
    </div>
  )
}

// Ảnh đầu trang: ảnh thật của shop (mỗi nhóm một ảnh trước, thiếu thì lấy thêm) bên cạnh tên shop, đánh giá, địa chỉ.
function ShopHero({ shop, categories, canOrder, onBrowse }) {
  const firstOfEach = categories.map((group) => group.products.find((product) => product.imageUrl)).filter(Boolean)
  const rest = categories.flatMap((group) => group.products).filter((product) => product.imageUrl && !firstOfEach.includes(product))
  const photos = [...firstOfEach, ...rest].slice(0, 3)

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__inner">
        <div className="hero__text">
          <h1 id="hero-title" className="hero__title">
            {shop.name}
          </h1>
          {shop.tagline && <p className="hero__tagline">{shop.tagline}</p>}
          <RatingBadge shop={shop} />
          {shop.address && (
            <p className="hero__address">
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
          <div className="hero__actions">
            <button type="button" className="btn btn--primary" onClick={onBrowse}>
              Xem mẫu và giá
            </button>
            {canOrder && (
              <Link to="/dat-hoa?theo-y=1" className="btn btn--outline">
                Nhờ shop làm theo ý
              </Link>
            )}
          </div>
        </div>
        {photos.length > 0 && (
          <div className={`hero__photos hero__photos--${photos.length}`}>
            {photos.map((product) => (
              <Link key={product.id} to={`/mau/${product.id}`} className="hero__photo">
                <img src={assetUrl(product.imageUrl)} alt={product.name} decoding="async" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
