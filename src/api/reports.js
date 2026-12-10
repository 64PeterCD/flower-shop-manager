import { api } from './client.js'

// GET /api/reports/sales?from&to (yyyy-mm-dd) -> { total, orders, unpaid, customWithoutAmount, days, items }
export const getSales = (from, to) => api.get('/reports/sales', { params: { from, to } }).then((res) => res.data)
