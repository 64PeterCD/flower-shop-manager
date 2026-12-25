import { Navigate, Route, Routes } from 'react-router'
import OwnerLayout from './components/OwnerLayout.jsx'
import RequireOwner from './components/RequireOwner.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import FlowerEditor from './pages/owner/FlowerEditor.jsx'
import Flowers from './pages/owner/Flowers.jsx'
import HomeShowcase from './pages/owner/HomeShowcase.jsx'
import Orders from './pages/owner/Orders.jsx'
import Restock from './pages/owner/Restock.jsx'
import Sales from './pages/owner/Sales.jsx'
import ShopSettings from './pages/owner/ShopSettings.jsx'
import Checkout from './pages/shop/Checkout.jsx'
import Menu from './pages/shop/Menu.jsx'
import OrderDone from './pages/shop/OrderDone.jsx'
import Policy from './pages/shop/Policy.jsx'
import ProductDetail from './pages/shop/ProductDetail.jsx'
import TrackOrder from './pages/shop/TrackOrder.jsx'

// Bảng định tuyến.
// Khách: bảng giá (trang chủ) → trang mẫu → đặt hoa → đã gửi → theo dõi đơn (/don/<mã>); chính sách. Không cần tài khoản.
// Chủ shop: /dang-nhap rồi /quan-ly/* (OwnerLayout vẽ khung, <Outlet /> là trang con).
export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route index element={<Menu />} />
        <Route path="mau/:productId" element={<ProductDetail />} />
        <Route path="chinh-sach" element={<Policy />} />
        <Route path="dat-hoa" element={<Checkout />} />
        <Route path="dat-hoa/xong" element={<OrderDone />} />
        <Route path="don/:token" element={<TrackOrder />} />
        <Route path="dang-nhap" element={<Login />} />

        <Route
          path="quan-ly"
          element={
            <RequireOwner>
              <OwnerLayout />
            </RequireOwner>
          }
        >
          <Route index element={<Orders />} />
          <Route path="hoa" element={<Flowers />} />
          <Route path="hoa/moi" element={<FlowerEditor />} />
          <Route path="hoa/:productId" element={<FlowerEditor />} />
          <Route path="nhap-hang" element={<Restock />} />
          <Route path="doi-gia" element={<Navigate to="/quan-ly/nhap-hang" replace />} />
          <Route path="doanh-thu" element={<Sales />} />
          <Route path="lich-su" element={<Navigate to="/quan-ly/nhap-hang" replace />} />
          <Route path="shop" element={<ShopSettings />} />
          <Route path="trang-chu" element={<HomeShowcase />} />
        </Route>

        {/* Địa chỉ cũ của bản lab: chuyển sang trang mới để link đã gửi khách không chết */}
        <Route path="bang-gia" element={<Navigate to="/" replace />} />
        <Route path="products/*" element={<Navigate to="/" replace />} />
        <Route path="order" element={<Navigate to="/dat-hoa" replace />} />
        <Route path="login" element={<Navigate to="/dang-nhap" replace />} />
        <Route path="admin/*" element={<Navigate to="/quan-ly" replace />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}
