import { api } from './client.js'

// Tất cả đều cần đăng nhập chủ shop (có giá nhập).

// GET /api/products -> mọi loại hoa kèm các cách bán, giá nhập
export const getProducts = () => api.get('/products').then((res) => res.data)

export const getProduct = (id) => api.get(`/products/${id}`).then((res) => res.data)

// POST /api/products { name, categoryId, options: [{ unit, label, price, costPrice }], ... }
export const createProduct = (body) => api.post('/products', body).then((res) => res.data)

// PUT /api/products/3 (cách bán có id thì sửa, không id thì thêm, thiếu thì xóa)
export const updateProduct = (id, body) => api.put(`/products/${id}`, body).then((res) => res.data)

// PUT /api/products/3/status { isSoldOut, isHidden }
export const setProductStatus = (id, body) => api.put(`/products/${id}/status`, body).then((res) => res.data)

export const deleteProduct = (id) => api.delete(`/products/${id}`)

// GET /api/products/3/history -> lịch sử giá
export const getPriceHistory = (id) => api.get(`/products/${id}/history`).then((res) => res.data)

// POST /api/uploads/image (multipart, trường "file") -> { url }
export function uploadImage(blob) {
  const form = new FormData()
  form.append('file', blob, 'hoa.jpg')
  return api.post('/uploads/image', form, { timeout: 60000 }).then((res) => res.data.url)
}
