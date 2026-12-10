import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client.js'
import { getMenu } from '../api/shop.js'
import { readJson, STORAGE_KEYS, writeJson } from '../utils/storage.js'

export const MENU_SAVED_EVENT = 'sachoa:menu-saved'
export const DEFAULT_SHOP_NAME = 'Hoa tươi Phụng Tiên'

// Bảng giá cho khách. Lưu bản mới nhất trên máy: mạng yếu / mất mạng vẫn mở ra xem được (kèm thông báo giờ lưu).
// Quay lại tab (mở khóa điện thoại) thì tải giá mới.
export default function useMenu() {
  const [state, setState] = useState(() => {
    const cached = readJson(STORAGE_KEYS.menu)
    return { menu: cached?.data ?? null, savedAt: cached?.savedAt ?? null, fresh: false, loading: true, error: null }
  })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    getMenu()
      .then((menu) => {
        if (ignore) return
        const savedAt = new Date().toISOString()
        writeJson(STORAGE_KEYS.menu, { data: menu, savedAt })
        window.dispatchEvent(new Event(MENU_SAVED_EVENT)) // để tiêu đề tab lấy đúng tên shop ngay lần mở đầu
        setState({ menu, savedAt, fresh: true, loading: false, error: null })
      })
      .catch((error) => !ignore && setState((current) => ({ ...current, loading: false, error: getErrorMessage(error) })))
    return () => {
      ignore = true
    }
  }, [version])

  // Đánh dấu "đang tải" ngay lúc bấm (không đặt state trong effect), rồi effect ở trên gọi API lại.
  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true, error: null }))
    setVersion((value) => value + 1)
  }, [])

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])

  return { ...state, reload }
}

// Tên shop đã lưu (cho tiêu đề tab) mà không cần gọi API.
export function cachedShopName() {
  return readJson(STORAGE_KEYS.menu)?.data?.shop?.name ?? DEFAULT_SHOP_NAME
}

export function cachedShopLogo() {
  return readJson(STORAGE_KEYS.menu)?.data?.shop?.logoUrl ?? null
}
