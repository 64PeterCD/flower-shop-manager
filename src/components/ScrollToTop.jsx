import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Vị trí cuộn của từng lần mở trang (theo location.key), để bấm "quay lại" về đúng chỗ đang xem.
const positions = new Map()

// Chuyển trang bằng react-router không tự cuộn, nên làm thủ công:
// mở trang mới thì lên đầu; bấm quay lại (POP) thì về chỗ cũ, ví dụ từ trang mẫu hoa về giữa bảng giá.
export default function ScrollToTop() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const current = useRef({ key: location.key, navigationType })

  useLayoutEffect(() => {
    current.current = { key: location.key, navigationType }
  })

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
  }, [])

  // Chỉ chạy khi đổi trang (đổi ?dip=... trên cùng trang thì giữ nguyên chỗ cuộn).
  // Lúc rời trang (cleanup chạy trước khi trang mới thay vào) thì ghi lại chỗ đang cuộn của trang cũ.
  useLayoutEffect(() => {
    const { key, navigationType: type } = current.current
    window.scrollTo(0, type === 'POP' ? (positions.get(key) ?? 0) : 0)
    return () => {
      positions.set(current.current.key, window.scrollY)
    }
  }, [location.pathname])

  return null
}
