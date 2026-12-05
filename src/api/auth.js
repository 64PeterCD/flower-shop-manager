import { api } from './client.js'

// POST /api/auth/login { phone, password } -> { token, expiresAt, user }
export const login = (body) => api.post('/auth/login', body).then((res) => res.data)

// GET /api/auth/me -> { user, token?, expiresAt? } (token mới khi token cũ sắp hết hạn)
export const getMe = () => api.get('/auth/me').then((res) => res.data)

// POST /api/auth/change-password { currentPassword, newPassword } -> { token, expiresAt, user }
export const changePassword = (body) => api.post('/auth/change-password', body).then((res) => res.data)

// POST /api/auth/logout-all -> mọi máy đang đăng nhập đều bị đăng xuất
export const logoutAll = () => api.post('/auth/logout-all')
