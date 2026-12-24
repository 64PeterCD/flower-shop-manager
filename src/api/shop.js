import { api } from './client.js'

// GET /api/menu -> { shop, categories: [{ ..., products: [{ ..., options: [{ id, name, price }] }] }], priceUpdatedAt }
export const getMenu = () => api.get('/menu').then((res) => res.data)

// GET /api/shop -> thông tin shop + danh sách khung giờ, dịp, cách bán
export const getShop = () => api.get('/shop').then((res) => res.data)

// PUT /api/shop (chủ shop)
export const updateShop = (body) => api.put('/shop', body).then((res) => res.data)

// GET /api/showcase (chủ shop) -> { heroImageUrl, heroTitle, heroText, heroOccasion, reviews, gallery, reviewSources }
export const getShowcase = () => api.get('/showcase').then((res) => res.data)

// PUT /api/showcase (chủ shop): lưu cả ảnh bìa, lời khách nói và ảnh mẫu đã làm trong một lần
export const updateShowcase = (body) => api.put('/showcase', body).then((res) => res.data)
