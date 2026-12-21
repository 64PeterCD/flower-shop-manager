import { useCallback, useEffect, useState } from 'react'
import { getNewOrderCount } from '../api/orders.js'

const EVERY_MS = 15_000 // khách đứng chờ ở quầy nên phải báo nhanh

// Số đơn mới chưa xử lý: hỏi mỗi 15 giây khi app đang mở trên màn hình, và ngay khi quay lại app.
export default function useNewOrders() {
  const [count, setCount] = useState(0)

  const refresh = useCallback(() => {
    getNewOrderCount()
      .then(setCount)
      .catch(() => {}) // mất mạng: giữ số cũ, lần sau hỏi lại
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(), EVERY_MS)
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  // Thông báo đơn mới tới (sw.js) trong lúc trang đang mở: cập nhật số ngay, không chờ 15 giây.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined
    const onMessage = (event) => event.data?.type === 'new-order' && refresh()
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [refresh])

  return { count, refresh }
}
