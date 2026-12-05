import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { shop } from '../data/shop.js'
import useAuth from '../hooks/useAuth.js'
import BrandMark from './BrandMark.jsx'
import ScrollToTop from './ScrollToTop.jsx'
import './Layout.css'

const ADMIN_MENU = [
  { to: '/admin', label: 'Tổng quan', end: true },
  { to: '/admin/imports/new', label: 'Nhập hoa' },
  { to: '/admin/imports', label: 'Phiếu nhập', end: true },
  { to: '/admin/products', label: 'Giá & kho' },
  { to: '/admin/orders', label: 'Đơn hàng' },
  { to: '/bang-gia', label: 'Bảng giá cho khách' },
]

// Khung của khu quản lý (/admin/...): thanh bên + nội dung từng trang con.
// Được bọc bởi <RequireAdmin> ở App.jsx nên chỉ tài khoản Admin mới vào tới đây;
// đăng xuất ở đây thì RequireAdmin tự chuyển sang /login.
export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const nav = useRef(null)

  // Điện thoại: dải tab vuốt ngang, nên kéo tab đang mở vào giữa tầm nhìn.
  useEffect(() => {
    const active = nav.current?.querySelector('a.active')
    if (active) nav.current.scrollLeft = active.offsetLeft - (nav.current.clientWidth - active.offsetWidth) / 2
  }, [pathname])

  return (
    <div className="admin">
      <ScrollToTop />
      <aside className="admin__sidebar">
        <Link to="/" className="brand brand--light">
          <BrandMark />
          {shop.name}
        </Link>
        <p className="admin__label">Quản lý shop</p>
        <nav ref={nav} aria-label="Menu quản lý">
          {ADMIN_MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin__user">
          <span className="admin__email">Đăng nhập: {user.email}</span>
          <button type="button" onClick={logout}>Đăng xuất</button>
        </div>
        <Link to="/" className="admin__back">← Trang web</Link>
      </aside>
      <div className="admin__content">
        <Outlet />
      </div>
    </div>
  )
}
