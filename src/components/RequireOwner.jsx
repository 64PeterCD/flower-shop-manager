import { Navigate, useLocation } from 'react-router'
import useAuth from '../hooks/useAuth.js'

// Bọc các trang quản lý: chưa đăng nhập thì sang /dang-nhap, đăng nhập xong quay lại đúng trang.
export default function RequireOwner({ children }) {
  const { isOwner } = useAuth()
  const location = useLocation()
  if (!isOwner) return <Navigate to="/dang-nhap" replace state={{ from: location }} />
  return children
}
