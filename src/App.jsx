import { Navigate, Route, Routes } from 'react-router'
import OwnerLayout from './components/OwnerLayout.jsx'
import RequireOwner from './components/RequireOwner.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import FlowerEditor from './pages/owner/FlowerEditor.jsx'
import Flowers from './pages/owner/Flowers.jsx'
import Orders from './pages/owner/Orders.jsx'
import PriceHistory from './pages/owner/PriceHistory.jsx'
import PriceLog from './pages/owner/PriceLog.jsx'
import PriceUpdate from './pages/owner/PriceUpdate.jsx'
import ShopSettings from './pages/owner/ShopSettings.jsx'
import Checkout from './pages/shop/Checkout.jsx'
import Menu from './pages/shop/Menu.jsx'
import OrderDone from './pages/shop/OrderDone.jsx'

// Bảng định tuyến.
// Khách: bảng giá (trang chủ) → đặt hoa → đã gửi. Không cần tài khoản.
// Chủ shop: /dang-nhap rồi /quan-ly/* (OwnerLayout vẽ khung, <Outlet /> là trang con).
export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route index element={<Menu />} />
        <Route path="dat-hoa" element={<Checkout />} />
        <Route path="dat-hoa/xong" element={<OrderDone />} />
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
          <Route path="hoa/:productId/lich-su-gia" element={<PriceHistory />} />
          <Route path="doi-gia" element={<PriceUpdate />} />
          <Route path="lich-su" element={<PriceLog />} />
          <Route path="shop" element={<ShopSettings />} />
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
