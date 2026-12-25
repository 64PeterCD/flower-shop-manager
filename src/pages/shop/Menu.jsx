import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import ApiState from '../../components/ApiState.jsx'
import Emoji from '../../components/Emoji.jsx'
import Icon from '../../components/Icon.jsx'
import useAuth from '../../hooks/useAuth.js'
import useCart from '../../hooks/useCart.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { formatDate, formatDateTime } from '../../utils/format.js'
import { recentOrders } from '../../utils/myOrders.js'
import { GIFT_OCCASIONS, matchesPrice, occasionEmoji, priceFilters } from '../../utils/occasions.js'
import CartBar from './CartBar.jsx'
import Cover from './Cover.jsx'
import FeaturedStrip from './FeaturedStrip.jsx'
import FloatingContact from './FloatingContact.jsx'
import FlowerCard from './FlowerCard.jsx'
import Highlights from './Highlights.jsx'
import OccasionTiles from './OccasionTiles.jsx'
import Reviews from './Reviews.jsx'
import ShopFooter from './ShopFooter.jsx'
import ShopHeader from './ShopHeader.jsx'
import WorkGallery from './WorkGallery.jsx'
import './Shop.css'

// Trang chủ của khách: ảnh bìa, ô chọn dịp, mẫu nổi bật, rồi bảng giá đầy đủ, lời khách nói, mẫu shop đã làm.
// Không cần tài khoản: chọn mẫu vào giỏ rồi gửi đơn cho shop.
// ?dip=Sinh nhật lọc theo dịp tặng, ?gia=300-500 lọc theo tầm giá (gia=giam: mẫu đang giảm giá). /?xem=1 là chế độ chủ shop đưa điện thoại cho khách xem tại quầy: chữ to, không có nút đặt.
export default function Menu() {
  usePageTitle('Bảng giá')
  const { menu, savedAt, error, loading, fresh, reload } = useMenu()
  const { isOwner } = useAuth()
  const cart = useCart()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const showMode = searchParams.get('xem') === '1'
  const occasion = searchParams.get('dip') ?? ''
  const price = searchParams.get('gia') ?? ''
  const [query, setQuery] = useState('')
  // Đơn khách đã đặt trên máy này: thêm nút "Đơn của tôi" ở đầu trang để quay lại trang theo dõi.
  const [myOrder] = useState(() => recentOrders()[0] ?? null)

  const shop = menu?.shop
  const categories = menu?.categories ?? []
  const canOrder = !showMode && shop?.acceptingOrders
  const keyword = query.trim().toLowerCase()
  const allProducts = categories.flatMap((group) => group.products)
  const occasionsInUse = GIFT_OCCASIONS.filter((item) => allProducts.some((product) => product.occasions?.includes(item)))
  const activeOccasion = occasionsInUse.includes(occasion) ? occasion : ''
  const priceOptions = showMode ? [] : priceFilters(allProducts)
  const activePrice = priceOptions.some((item) => item.value === price) ? price : ''
  const filtered = Boolean(keyword || activeOccasion || activePrice)
  const groups = categories
    .map((group) => ({
      ...group,
      products: group.products.filter(
        (product) =>
          `${product.name} ${product.flowers} ${product.description}`.toLowerCase().includes(keyword) &&
          (!activeOccasion || product.occasions?.includes(activeOccasion)) &&
          matchesPrice(product, activePrice),
      ),
    }))
    .filter((group) => group.products.length > 0)
  const found = groups.reduce((sum, group) => sum + group.products.length, 0)
  const { count, total } = cartLines(cart.quantities, menu)
  const cartShown = canOrder && count > 0
  const floating = !showMode && !isOwner

  function jumpTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { replace: true })
  }

  const pickOccasion = (value) => setFilter('dip', value)

  function clearFilters() {
    setQuery('')
    const next = new URLSearchParams(searchParams)
    next.delete('dip')
    next.delete('gia')
    setSearchParams(next, { replace: true })
  }

  // Bấm nút trên ảnh bìa hoặc một ô dịp: lọc theo dịp đó rồi cuộn xuống bảng giá.
  function browse(value) {
    pickOccasion(occasionsInUse.includes(value) ? value : '')
    jumpTo('bang-gia')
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
        ) : isOwner ? (
          <Link to="/quan-ly" className="shop-head__pill">
            <Icon name="store" size={18} /> Quản lý
          </Link>
        ) : (
          myOrder && (
            <Link to={`/don/${myOrder.token}`} className="shop-head__pill" aria-label={`Xem đơn ${myOrder.code} của tôi`}>
              <Icon name="bag" size={18} />
              <span>
                Đơn<span className="shop-head__pill-more"> của tôi</span>
              </span>
            </Link>
          )
        )}
      </ShopHeader>

      {!showMode && shop && (
        <>
          <Cover shop={shop} categories={categories} onBrowse={browse} />
          <OccasionTiles occasions={occasionsInUse} products={allProducts} active={activeOccasion} canOrder={canOrder} onPick={browse} />
          <FeaturedStrip categories={categories} />
          <Highlights shop={shop} />
        </>
      )}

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
            {showMode ? <h1 className="menu__title">Bảng giá hoa</h1> : <h2 className="menu__title">{activeOccasion ? `Hoa ${activeOccasion.toLowerCase()}` : 'Tất cả mẫu và giá'}</h2>}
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
              Lọc theo dịp tặng
            </p>
            <div className="occasions__chips" role="group" aria-labelledby="dip-label">
              <button type="button" className="chip chip--small" aria-pressed={!activeOccasion} onClick={() => pickOccasion('')}>
                Tất cả
              </button>
              {occasionsInUse.map((item) => (
                <button key={item} type="button" className="chip chip--small" aria-pressed={activeOccasion === item} onClick={() => pickOccasion(item)}>
                  <Emoji name={occasionEmoji(item)} size={18} /> {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {priceOptions.length > 0 && (
          <div className="occasions">
            <p className="occasions__label" id="gia-label">
              Lọc theo tầm giá
            </p>
            <div className="occasions__chips" role="group" aria-labelledby="gia-label">
              <button type="button" className="chip chip--small" aria-pressed={!activePrice} onClick={() => setFilter('gia', '')}>
                Mọi giá
              </button>
              {priceOptions.map((item) => (
                <button key={item.value} type="button" className="chip chip--small" aria-pressed={activePrice === item.value} onClick={() => setFilter('gia', item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {filtered && found > 0 && (
          <p className="menu__found" role="status">
            Có {found} mẫu khớp.{' '}
            <button type="button" className="link-button" onClick={clearFilters}>
              Bỏ lọc
            </button>
          </p>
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
            <p>{filtered ? 'Chưa có mẫu nào khớp. Thử chữ khác, đổi tầm giá hoặc bỏ lọc.' : 'Shop chưa đưa hoa lên bảng giá.'}</p>
            {filtered && (
              <button type="button" className="btn btn--outline btn--sm" onClick={clearFilters}>
                Xem tất cả mẫu
              </button>
            )}
          </div>
        )}

        {canOrder && menu && (
          <section className="custom-card" aria-labelledby="custom-title">
            <div className="custom-card__art" aria-hidden="true">
              <Emoji name="bouquet" size={96} />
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

      {!showMode && menu && (
        <>
          <Reviews shop={shop} reviews={menu.reviews ?? []} />
          <WorkGallery photos={menu.gallery ?? []} />
        </>
      )}

      {!showMode && <ShopFooter shop={shop} />}
      {/* Thanh giỏ hiện thì nút Liên hệ thu gọn vào trong thanh giỏ, không nổi đè lên nút chọn hoa */}
      {floating && !cartShown && <FloatingContact shop={shop} />}
      {cartShown && <CartBar count={count} total={total} contact={floating && <FloatingContact shop={shop} docked />} />}
    </div>
  )
}
