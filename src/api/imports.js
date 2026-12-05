import { api } from './client.js'

// GET /api/imports -> các phiếu nhập gần nhất
export const getImports = () => api.get('/imports').then((res) => res.data)

// POST /api/imports { importDate, supplier, note, lines: [{ productId, quantity, costPrice, salePrice }] }
export const createImport = (body) => api.post('/imports', body).then((res) => res.data)

// DELETE /api/imports/{id} -> hoàn tác phiếu nhập nhầm
export const undoImport = (id) => api.delete(`/imports/${id}`)
