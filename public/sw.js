// Service worker của trang: chỉ để hiện thông báo "Đơn mới" trên máy chủ shop, kể cả khi đã tắt trang web.
// Không lưu trang vào bộ nhớ đệm, nên mỗi lần mở vẫn là bản mới nhất.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(data.title || 'Có đơn mới', {
        body: data.body || 'Bấm để xem đơn.',
        icon: '/icon-192.png',
        badge: '/badge-96.png',
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        vibrate: [200, 100, 200, 100, 200],
        data: { url: data.url || '/quan-ly' },
      })
      // Trang quản lý đang mở thì tải lại danh sách đơn ngay.
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) client.postMessage({ type: 'new-order' })
    })(),
  )
})

// Bấm vào thông báo: mở đúng đơn, dùng lại tab đang mở nếu có.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/quan-ly', self.location.origin)
  if (target.origin !== self.location.origin) return

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const open = windows.find((client) => new URL(client.url).origin === target.origin)
      if (open) {
        await open.focus()
        try {
          await open.navigate(target.href)
          return
        } catch {
          // tab không do service worker này quản lý: mở tab mới bên dưới
        }
      }
      await self.clients.openWindow(target.href)
    })(),
  )
})
