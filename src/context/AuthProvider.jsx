import { useCallback, useEffect, useMemo, useState } from 'react'
import * as authApi from '../api/auth.js'
import { AUTH_EXPIRED_EVENT } from '../api/client.js'
import { AUTH_KEY, clearAuth, loadAuth, saveAuth } from '../utils/authStorage.js'
import { forgetThisDevice } from '../utils/push.js'
import { AuthContext } from './AuthContext.js'

// Phiên đăng nhập của chủ shop. Nguồn gốc là localStorage (utils/authStorage.js), state React chỉ là bản sao để giao diện vẽ lại.
// Token sống 90 ngày; mỗi lần mở app, GET /api/auth/me gia hạn khi token còn dưới 30 ngày.
export default function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadAuth)

  // Bấm Đăng xuất: máy này cũng thôi nhận thông báo đơn mới (gửi kèm token trước khi xóa phiên).
  const logout = useCallback(() => {
    const token = loadAuth()?.token
    if (token) forgetThisDevice(token)
    clearAuth()
    setAuth(null)
  }, [])

  const startSession = useCallback((response) => {
    const next = { token: response.token, expiresAt: response.expiresAt, user: response.user }
    saveAuth(next)
    setAuth(next)
    return response.user
  }, [])

  // Mở app: hỏi server token còn dùng được không, lấy tên mới nhất, nhận token gia hạn nếu có.
  useEffect(() => {
    const saved = loadAuth()
    if (!saved) return undefined

    let ignore = false
    authApi
      .getMe()
      .then((me) => {
        const current = loadAuth()
        if (ignore || !current || current.token !== saved.token) return // đã đăng xuất / đăng nhập lại trong lúc chờ
        const next = me.token ? { token: me.token, expiresAt: me.expiresAt, user: me.user } : { ...current, user: me.user }
        saveAuth(next)
        setAuth(next)
      })
      .catch(() => {}) // lỗi mạng: giữ nguyên phiên; token bị thu hồi thì interceptor đã phát sự kiện đăng xuất
    return () => {
      ignore = true
    }
  }, [])

  // Đồng bộ: server báo hết phiên, hoặc đăng nhập / đăng xuất ở tab khác.
  useEffect(() => {
    const onExpired = () => setAuth(null)
    const onStorage = (event) => {
      if (event.key === AUTH_KEY || event.key === null) setAuth(loadAuth())
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const login = useCallback(async (phone, password) => startSession(await authApi.login({ phone, password })), [startSession])

  const changePassword = useCallback(
    async (currentPassword, newPassword) => startSession(await authApi.changePassword({ currentPassword, newPassword })),
    [startSession],
  )

  const logoutEverywhere = useCallback(async () => {
    await authApi.logoutAll()
    logout()
  }, [logout])

  const value = useMemo(
    () => ({
      user: auth?.user ?? null,
      isOwner: auth?.user.role === 'Admin',
      login,
      logout,
      changePassword,
      logoutEverywhere,
    }),
    [auth, login, logout, changePassword, logoutEverywhere],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
