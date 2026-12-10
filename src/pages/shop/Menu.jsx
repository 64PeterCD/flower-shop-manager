import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import ApiState from '../../components/ApiState.jsx'
import Bouquet from '../../components/Bouquet.jsx'
import Icon from '../../components/Icon.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import QuantityStepper from '../../components/QuantityStepper.jsx'
import useAuth from '../../hooks/useAuth.js'
import useCart from '../../hooks/useCart.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { formatDate, formatDateTime, formatPrice } from '../../utils/format.js'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

// Bảng giá cho khách (trang chủ). Không cần tài khoản: chọn cành / bó vào giỏ rồi gửi đơn cho shop.
// /?xem=1 là chế độ chủ shop đưa điện thoại cho khách xem tại quầy: chữ to, không có nút đặt.
export default function Menu() {
  usePageTitle('Bảng giá')
  const { menu, savedAt, error, loading, fresh, reload } = useMenu()
  const { isOwner } = useAuth()
  const cart = useCart()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const showMode = searchParams.get('xem') === '1'
  const [query, setQuery] = useState('')

  const shop = menu?.shop
  const canOrder = !showMode && shop?.acceptingOrders
  const keyword = query.trim().toLowerCase()
  const groups = (menu?.categories ?? [])
    .map((group) => ({
      ...group,
      products: group.products.filter((product) =>
        `${product.name} ${product.flowers} ${product.description}`.toLowerCase().includes(keyword),
      ),
    }))
    .filter((group) => group.products.length > 0)
  const { count, total } = cartLines(cart.quantities, menu)

  function jumpTo(slug) {
    document.getElementById(`nhom-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function exitShowMode() {
    if (document.fullscreenElement) document.exitFullscreen?.()
    navigate(isOwner ? '/quan-ly/hoa' : '/', { replace: true })
  }

  return (
    <div className={`shop-page ${showMode ? 'shop-page--show' : ''} ${count > 0 && canOrder ? 'shop-page--with-cart' : ''}`}>
      {/* Chủ shop đang cầm máy (quản lý hoặc đưa khách xem tại quầy) thì không cần nút gọi / Zalo cho chính mình */}
      <ShopHeader shop={shop} contact={!showMode && !isOwner}>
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

      {menu && groups.length > 0 && (
        <nav className="cat-nav" aria-label="Nhóm hoa">
          <div className="cat-nav__inner">
            {groups.map((group) => (
              <button key={group.id} type="button" className="chip chip--small" onClick={() => jumpTo(group.slug)}>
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
          <div className="menu__intro">
            <h1 className="menu__title">Bảng giá hoa</h1>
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
                  placeholder="Tìm: hồng, cúc, hướng dương..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {canOrder && !keyword && (
          <section className="custom-card" aria-labelledby="custom-title">
            <div className="custom-card__art" aria-hidden="true">
              <Bouquet color="#f09ab5" kinds={['rose', 'daisy', 'tulip']} seed={3} />
            </div>
            <div>
              <h2 id="custom-title">Chưa chọn được mẫu?</h2>
              <p>Cho shop biết dịp tặng, ngân sách và màu bạn thích, shop làm bó hợp ý rồi gọi xác nhận.</p>
              <Link to="/dat-hoa?theo-y=1" className="btn btn--dark btn--sm">
                Nhờ shop làm theo ý <Icon name="arrow" size={18} />
              </Link>
            </div>
          </section>
        )}

        {groups.map((group) => (
          <section key={group.id} id={`nhom-${group.slug}`} className="menu-group" aria-labelledby={`tieu-de-${group.slug}`}>
            <h2 id={`tieu-de-${group.slug}`}>{group.name}</h2>
            {group.description && <p className="menu-group__desc">{group.description}</p>}
            <ul className="flowers">
              {group.products.map((product) => (
                <FlowerCard key={product.id} product={product} canOrder={canOrder} cart={cart} />
              ))}
            </ul>
          </section>
        ))}

        {menu && groups.length === 0 && (
          <p className="empty">{keyword ? 'Không thấy hoa nào khớp với chữ bạn tìm.' : 'Shop chưa đưa hoa lên bảng giá.'}</p>
        )}
      </main>

      {!showMode && shop && (
        <footer className="shop-foot">
          <p className="shop-foot__name">{shop.name}</p>
          {shop.address && <p>{shop.address}</p>}
          {shop.mapUrl && (
            <p>
              <a href={shop.mapUrl} className="btn btn--outline" target="_blank" rel="noreferrer">
                <Icon name="pin" size={18} /> Chỉ đường tới shop
              </a>
            </p>
          )}
          {shop.phone && (
            <p>
              Gọi đặt hoa: <a href={`tel:${shop.phone}`}>{shop.phone}</a>
            </p>
          )}
          <p className="shop-foot__owner">
            <Link to="/dang-nhap">Chủ shop đăng nhập</Link>
          </p>
        </footer>
      )}

      {canOrder && count > 0 && (
        <div className="cart-bar">
          <div className="cart-bar__inner">
            <p className="cart-bar__summary">
              <Icon name="bag" size={22} />
              <span>
                <strong>{formatPrice(total)}</strong>
                <small>{count} món đã chọn</small>
              </span>
            </p>
            <Link to="/dat-hoa" className="btn btn--primary">
              Đặt hoa <Icon name="arrow" size={18} />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function FlowerCard({ product, canOrder, cart }) {
  const soldOut = product.isSoldOut
  return (
    <li className={`flower ${soldOut ? 'flower--out' : ''}`}>
      <div className="flower__art">
        <ProductImage product={product} />
      </div>
      <div className="flower__body">
        <h3 className="flower__name">{product.name}</h3>
        {product.description && <p className="flower__desc">{product.description}</p>}
        {soldOut && <span className="badge badge--warn">Tạm hết</span>}
        <ul className="options">
          {product.options.map((option) => {
            const quantity = cart.quantityOf(option.id)
            const label = `${product.name} (${option.name})`
            return (
              <li key={option.id} className={`option ${quantity > 0 ? 'option--picked' : ''}`}>
                <span className="option__name">{option.name}</span>
                <span className="option__leader" aria-hidden="true" />
                <span className="option__price">{formatPrice(option.price)}</span>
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
      </div>
    </li>
  )
}
