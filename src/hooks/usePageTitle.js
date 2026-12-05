import { useEffect } from 'react'
import { cachedShopName } from './useMenu.js'

// Đổi tiêu đề tab theo trang. `prefix` dùng cho số đơn mới, vd "(2)".
export default function usePageTitle(title, prefix = '') {
  useEffect(() => {
    const name = cachedShopName()
    document.title = `${prefix ? `${prefix} ` : ''}${title ? `${title} · ${name}` : name}`
  }, [title, prefix])
}
