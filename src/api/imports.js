import { api } from './client.js'

// GET /api/imports -> các phiếu gần nhất (mới nhất trước)
export const getImports = () => api.get('/imports').then((res) => res.data)

// POST /api/imports { importDate, supplier, note, lines: [{ optionId, quantity, costPrice, salePrice }] }
export const createImport = (body) => api.post('/imports', body).then((res) => res.data)

// DELETE /api/imports/{id} -> xóa phiếu lưu nhầm (trả giá cũ)
export const undoImport = (id) => api.delete(`/imports/${id}`)
