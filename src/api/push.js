import { api } from './client.js'

// GET /api/push/key -> { publicKey } (503 nếu máy chủ chưa cài phần thông báo)
export const getPushKey = () => api.get('/push/key').then((res) => res.data)

// POST /api/push/devices { endpoint, p256dh, auth, label } -> lưu máy này để nhận thông báo đơn mới
export const savePushDevice = (body) => api.post('/push/devices', body)

// POST /api/push/devices/forget { endpoint }. Lúc đăng xuất phiên sắp bị xóa nên truyền token vào thẳng.
export const forgetPushDevice = (endpoint, token) =>
  api.post('/push/devices/forget', { endpoint }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined)

// POST /api/push/devices/list { endpoint? } -> [{ id, label, createdAt, lastSentAt, thisDevice }]
export const listPushDevices = (endpoint) => api.post('/push/devices/list', { endpoint: endpoint ?? null }).then((res) => res.data)

// POST /api/push/test { endpoint } -> gửi một thông báo thử tới máy này
export const testPush = (endpoint) => api.post('/push/test', { endpoint })
