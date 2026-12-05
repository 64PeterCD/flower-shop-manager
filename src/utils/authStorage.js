import { STORAGE_KEYS } from './storage.js'

// Phiên đăng nhập của chủ shop trong localStorage: { token, expiresAt, user: { id, phone, displayName, role } }.
// Token sống 90 ngày và được gia hạn khi mở app, nên chủ shop gần như không phải đăng nhập lại.
const KEY = STORAGE_KEYS.auth

export const AUTH_KEY = KEY

export function loadAuth() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    // Dữ liệu hỏng hoặc token đã hết hạn thì bỏ luôn.
    if (!data?.token || !data?.user?.phone || !(new Date(data.expiresAt) > new Date())) {
      localStorage.removeItem(KEY)
      return null
    }
    return data
  } catch {
    return null
  }
}

export function saveAuth(auth) {
  try {
    localStorage.setItem(KEY, JSON.stringify(auth))
  } catch {
    // localStorage bị chặn: phiên hiện tại vẫn dùng được, chỉ không nhớ sau khi tải lại.
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(KEY)
    localStorage.removeItem('sachoa.auth') // phiên của bản bài lab cũ
  } catch {
    // bỏ qua
  }
}
