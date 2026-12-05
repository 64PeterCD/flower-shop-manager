import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getCategories } from '../api/categories.js'
import { getProducts } from '../api/products.js'
import ApiState from '../components/ApiState.jsx'
import BrandMark from '../components/BrandMark.jsx'
import Icon from '../components/Icon.jsx'
import ProductArt from '../components/ProductArt.jsx'
import { shop } from '../data/shop.js'
import useApi from '../hooks/useApi.js'
import useAuth from '../hooks/useAuth.js'
import usePageTitle from '../hooks/usePageTitle.js'
import { formatDate, formatPrice, todayIso } from '../utils/format.js'
import './Pages.css'
import './PriceMenu.css'

// "2026-12-05T08:00:00Z" -> "2026-12-05" theo giờ máy
const localDay = (value) => new Date(value).toLocaleDateString('sv-SE')

// Bảng giá cho khách và nhân viên: chỉ có GIÁ BÁN (API công khai không gửi giá nhập).
// /bang-gia?khach=1 là chế độ đưa cho khách xem: bỏ hết nút phụ, chữ to.
export default function PriceMenu() {
  usePageTitle('Bảng giá')
  const { isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const showMode = searchParams.get('khach') === '1'
  const category = searchParams.get('loai') ?? 'all'
  const [query, setQuery] = useState('')

  const productsApi = useApi(() => getProducts(), [])
  const categoriesApi = useApi(() => getCategories(), [])

  // Giá đổi theo đợt hoa: quay lại tab (hoặc mở khóa điện thoại) thì tải giá mới.
  const { reload } = productsApi
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])

  const products = (productsApi.data ?? []).filter((product) => product.price > 0)
  const keyword = showMode ? '' : query.trim().toLowerCase()
  const visible = products.filter(
    (product) =>
      (category === 'all' || product.categorySlug === category) &&
      `${product.name} ${product.flowers}`.toLowerCase().includes(keyword),
  )

  // Hoa cành đứng đầu vì được hỏi giá nhiều nhất.
  const categories = [...(categoriesApi.data ?? [])].sort((a, b) => (b.slug === 'hoa-canh') - (a.slug === 'hoa-canh'))
  const groups = categories
    .map((item) => ({ ...item, products: visible.filter((product) => product.categoryId === item.id) }))
    .filter((group) => group.products.length > 0)

  const updatedDays = products.filter((product) => product.priceUpdatedAt).map((product) => localDay(product.priceUpdatedAt))
  const lastUpdated = updatedDays.sort().at(-1)

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  function toggleShowMode() {
    if (showMode) {
      if (document.fullscreenElement) document.exitFullscreen?.()
      setParam('khach', null)
    } else {
      setQuery('')
      document.documentElement.requestFullscreen?.().catch(() => {}) // máy không hỗ trợ toàn màn hình thì thôi
      setParam('khach', '1')
    }
  }

  return (
    <div className={`price-menu ${showMode ? 'price-menu--show' : ''}`}>
      <header className="menu-head">
        <span className="brand brand--light">
          <BrandMark />
          <span className="menu-head__name">{shop.name}</span>
        </span>
        <div className="menu-head__actions">
          {!showMode && (
            <Link to={isAdmin ? '/admin' : '/'} className="menu-head__link">
              {isAdmin ? 'Quản lý' : 'Trang chủ'}
            </Link>
          )}
          <button type="button" className="menu-head__button" onClick={toggleShowMode}>
            <Icon name={showMode ? 'close' : 'expand'} size={18} />
            {showMode ? 'Thoát' : 'Cho khách xem'}
          </button>
        </div>
      </header>

      <main className="menu">
        <h1>Bảng giá hoa</h1>
        <p className="menu__date">
          Hôm nay {formatDate(todayIso())}
          {lastUpdated && `, giá cập nhật ngày ${formatDate(lastUpdated)}`}. Giá có thể thay đổi theo đợt hoa về.
        </p>

        <div className="menu__tools">
          {!showMode && (
            <div className="menu-search">
              <Icon name="search" size={20} />
              <input
                type="search"
                aria-label="Tìm hoa theo tên"
                placeholder="Tìm nhanh: hồng, tulip..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          )}
          <div className="chips" role="group" aria-label="Chọn loại">
            <button type="button" className="chip" aria-pressed={category === 'all'} onClick={() => setParam('loai', null)}>
              Tất cả
            </button>
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className="chip"
                aria-pressed={category === item.slug}
                onClick={() => setParam('loai', item.slug)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <ApiState loading={productsApi.loading && !productsApi.data} error={productsApi.error} onRetry={reload} />

        {groups.map((group) => (
          <section key={group.id} className="menu-group" aria-labelledby={`menu-${group.slug}`}>
            <h2 id={`menu-${group.slug}`}>{group.name}</h2>
            <ul>
              {group.products.map((product) => (
                <li key={product.id} className={`price-row ${product.stock === 0 ? 'price-row--out' : ''}`}>
                  <div className="price-row__art">
                    <ProductArt product={product} />
                  </div>
                  <div className="price-row__info">
                    <span className="price-row__name">{product.name}</span>
                    <span className="price-row__flowers">
                      {product.stock === 0 ? <strong className="price-row__out">Tạm hết</strong> : product.flowers}
                    </span>
                  </div>
                  <span className="price-row__leader" aria-hidden="true" />
                  <span className="price-row__price">
                    {formatPrice(product.price)}
                    <small>/{product.unit}</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {productsApi.data && groups.length === 0 && <p className="empty">Không tìm thấy loại hoa nào khớp.</p>}
      </main>
    </div>
  )
}
