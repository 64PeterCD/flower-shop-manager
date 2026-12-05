import { api } from './client.js'

// Các endpoint dưới đây trả GIÁ NHẬP nên cần đăng nhập bằng tài khoản chủ shop (Admin).

// GET /api/inventory -> [{ product, costPrice, isHidden, lastImportDate }]
export const getInventory = () => api.get('/inventory').then((res) => res.data)

// GET /api/inventory/{id}/history -> lịch sử giá, mới nhất trước
export const getPriceHistory = (id) => api.get(`/inventory/${id}/history`).then((res) => res.data)
