import { NavLink, Outlet, useNavigate } from 'react-router'
import useAuth from '../hooks/useAuth.js'
import { cachedShopName } from '../hooks/useMenu.js'
import useNewOrders from '../hooks/useNewOrders.js'
import BrandMark from './BrandMark.jsx'
import Icon from './Icon.jsx'
import '../pages/owner/Owner.css'

const NAV = [
  { to: '/quan-ly', end: true, icon: 'list', label: 'Đơn hàng', short: 'Đơn', badge: true },
  { to: '/quan-ly/hoa', icon: 'flower', label: 'Hoa & giá', short: 'Hoa & giá' },
  { to: '/quan-ly/doi-gia', icon: 'tag', label: 'Hoa về, đổi giá', short: 'Đổi giá' },
  { to: '/quan-ly/shop', icon: 'store', label: 'Thông tin shop', short: 'Shop' },
]

// Khung khu quản lý: thanh bên trên máy tính, thanh tab dưới đáy trên điện thoại.
// Nút "Cho khách xem" mở bảng giá chữ to (toàn màn hình nếu máy cho) để đưa điện thoại cho khách.
export default function OwnerLayout() {
  const { user } = useAuth()
  const { count, refresh } = useNewOrders()
  const navigate = useNavigate()
  const shopName = cachedShopName()

  function showToCustomer() {
    const root = document.documentElement
    if (root.requestFullscreen) root.requestFullscreen().catch(() => {})
    navigate('/?xem=1')
  }

  const badge = count > 0 && (
    <span className="count-badge" aria-label={`${count} đơn mới`}>
      {count > 99 ? '99+' : count}
    </span>
  )

  return (
    <div className="owner">
      <aside className="owner-side">
        <div className="owner-side__brand">
          <BrandMark size={36} />
          <div>
            <p className="owner-side__shop">{shopName}</p>
            <p className="owner-side__user">{user?.displayName}</p>
          </div>
        </div>
        <nav className="owner-nav" aria-label="Quản lý">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
              {item.badge && badge}
            </NavLink>
          ))}
          <NavLink to="/quan-ly/lich-su">
            <Icon name="history" size={20} />
            <span>Lịch sử đổi giá</span>
          </NavLink>
        </nav>
        <div className="owner-side__foot">
          <button type="button" className="btn btn--primary btn--block" onClick={showToCustomer}>
            <Icon name="eye" size={20} /> Cho khách xem
          </button>
          <a href="/" target="_blank" rel="noreferrer" className="owner-side__link">
            <Icon name="link" size={16} /> Mở trang đặt hoa của khách
          </a>
        </div>
      </aside>

      <header className="owner-top">
        <div className="owner-top__brand">
          <BrandMark size={30} />
          <span>{shopName}</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={showToCustomer}>
          <Icon name="eye" size={18} /> Cho khách xem
        </button>
      </header>

      <main className="owner-main">
        <Outlet context={{ newCount: count, refreshNewOrders: refresh }} />
      </main>

      <nav className="owner-tabs" aria-label="Quản lý">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}>
            <span className="owner-tabs__icon">
              <Icon name={item.icon} size={22} />
              {item.badge && badge}
            </span>
            <span>{item.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
