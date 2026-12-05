import { api } from './client.js'

// GET /api/menu -> { shop, categories: [{ ..., products: [{ ..., options: [{ id, name, price }] }] }], priceUpdatedAt }
export const getMenu = () => api.get('/menu').then((res) => res.data)

// GET /api/shop -> thông tin shop + danh sách khung giờ, dịp, cách bán
export const getShop = () => api.get('/shop').then((res) => res.data)

// PUT /api/shop (chủ shop)
export const updateShop = (body) => api.put('/shop', body).then((res) => res.data)
