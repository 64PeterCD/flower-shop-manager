import { api } from './client.js'

// GET /api/imports -> các lần đổi giá gần nhất
export const getImports = () => api.get('/imports').then((res) => res.data)

// POST /api/imports { importDate, supplier, note, lines: [{ optionId, quantity, costPrice, salePrice }] }
export const createImport = (body) => api.post('/imports', body).then((res) => res.data)

// DELETE /api/imports/{id} -> hoàn tác lần lưu nhầm (trả giá cũ)
export const undoImport = (id) => api.delete(`/imports/${id}`)
