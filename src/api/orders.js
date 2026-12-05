import { api } from './client.js'

// POST /api/orders — khách gửi đơn (không cần đăng nhập) -> { code, itemsTotal, createdAt, items }
export const createOrder = (body) => api.post('/orders', body).then((res) => res.data)

// Các hàm dưới cần đăng nhập chủ shop.
export const getOrders = (params) => api.get('/orders', { params }).then((res) => res.data)

export const getNewOrderCount = () => api.get('/orders/new-count').then((res) => res.data.count)

// PUT /api/orders/12 { status, deliveryDate, deliverySlot, address, shopNote }
export const updateOrder = (id, body) => api.put(`/orders/${id}`, body).then((res) => res.data)

// DELETE /api/orders/12 (chỉ đơn đã hủy)
export const deleteOrder = (id) => api.delete(`/orders/${id}`)
