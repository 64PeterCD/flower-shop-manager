import { useCallback, useEffect, useMemo, useState } from 'react'
import { readJson, STORAGE_KEYS, writeJson } from '../utils/storage.js'
import { CartContext } from './CartContext.js'

const MAX_QUANTITY = 999

// Giỏ chỉ nhớ "cách bán nào, mấy cái" ({ optionId: số lượng }). Tên và giá luôn lấy từ bảng giá mới nhất,
// nên shop đổi giá thì giỏ tự theo giá mới, món bị gỡ thì tự rơi ra khi gửi.
export default function CartProvider({ children }) {
  const [quantities, setQuantities] = useState(() => readJson(STORAGE_KEYS.cart, {}))

  useEffect(() => {
    writeJson(STORAGE_KEYS.cart, Object.keys(quantities).length ? quantities : null)
  }, [quantities])

  // Mở hai tab: thêm hoa ở tab này thì tab kia cũng thấy.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEYS.cart || event.key === null) setQuantities(readJson(STORAGE_KEYS.cart, {}))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setQuantity = useCallback((optionId, quantity) => {
    setQuantities((current) => {
      const next = { ...current }
      const value = Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity)))
      if (value > 0) next[optionId] = value
      else delete next[optionId]
      return next
    })
  }, [])

  const add = useCallback((optionId, step = 1) => {
    setQuantities((current) => ({ ...current, [optionId]: Math.min(MAX_QUANTITY, (current[optionId] ?? 0) + step) }))
  }, [])

  const clear = useCallback(() => setQuantities({}), [])

  const value = useMemo(
    () => ({ quantities, add, setQuantity, clear, quantityOf: (optionId) => quantities[optionId] ?? 0 }),
    [quantities, add, setQuantity, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
