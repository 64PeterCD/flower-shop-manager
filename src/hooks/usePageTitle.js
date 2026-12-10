import { useEffect } from 'react'
import { cachedShopName, MENU_SAVED_EVENT } from './useMenu.js'

// Đổi tiêu đề tab theo trang. `prefix` dùng cho số đơn mới, vd "(2)".
export default function usePageTitle(title, prefix = '') {
  useEffect(() => {
    const apply = () => {
      const name = cachedShopName()
      document.title = `${prefix ? `${prefix} ` : ''}${title ? `${title} · ${name}` : name}`
    }
    apply()
    window.addEventListener(MENU_SAVED_EVENT, apply)
    return () => window.removeEventListener(MENU_SAVED_EVENT, apply)
  }, [title, prefix])
}
