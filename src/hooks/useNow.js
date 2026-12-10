import { useEffect, useState } from 'react'

// Giờ hiện tại, tự cập nhật (và cập nhật ngay khi quay lại app sau khi tắt màn hình).
export default function useNow(everyMs = 10_000) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const tick = () => setNow(new Date())
    const timer = setInterval(tick, everyMs)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [everyMs])

  return now
}
