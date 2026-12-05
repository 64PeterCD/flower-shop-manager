import axios from 'axios'
import { clearAuth, loadAuth } from '../utils/authStorage.js'

// Phát ra khi server từ chối token (hết hạn / bị thu hồi) để AuthProvider đăng xuất.
export const AUTH_EXPIRED_EVENT = 'sachoa:auth-expired'

// Mặc định API nằm cùng máy với trang web (cổng 5080), nên mở trang bằng IP mạng nội bộ trên điện thoại vẫn gọi đúng.
// Đổi địa chỉ API bằng biến môi trường VITE_API_URL (xem .env.example).
const BASE_URL = import.meta.env.VITE_API_URL ?? `http://${window.location.hostname}:5080/api`

// Không đặt sẵn Content-Type: Axios tự chọn JSON cho object và multipart cho FormData (tải ảnh).
export const api = axios.create({ baseURL: BASE_URL, timeout: 15000 })

// Ảnh hoa nằm ở API ("/uploads/abc.jpg"): ghép với địa chỉ gốc của API.
const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '')
export const assetUrl = (path) => (path ? `${API_ORIGIN}${path}` : null)

// Đang đăng nhập thì tự gắn "Authorization: Bearer <token>" vào mọi request.
api.interceptors.request.use((config) => {
  const auth = loadAuth()
  if (auth) config.headers.Authorization = `Bearer ${auth.token}`
  return config
})

// 401 trên request có gửi token nghĩa là phiên đã hết hạn / bị thu hồi -> xóa phiên và báo cho ứng dụng.
// (Đăng nhập sai mật khẩu cũng trả 401 nhưng request đó không mang token nên không bị tính.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      clearAuth()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  },
)

// Đưa lỗi của Axios về một câu tiếng Việt để hiện cho người dùng.
export function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data
    if (data && typeof data === 'object') {
      // ASP.NET Core trả lỗi theo chuẩn ProblemDetails; lỗi kiểm tra dữ liệu có thêm "errors".
      const firstValidation = data.errors ? Object.values(data.errors).flat()[0] : null
      const message = firstValidation ?? data.detail ?? data.title
      if (message) return message
    }
    if (status === 401) return 'Phiên đăng nhập đã hết, hãy đăng nhập lại.'
    if (status === 403) return 'Bạn không có quyền làm việc này.'
    if (status) return `Lỗi ${status}`
    if (error.code === 'ECONNABORTED') return 'Mạng chậm quá, thử lại nhé.'
    return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'
  }
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra.'
}

// Lỗi kiểm tra dữ liệu theo từng ô: { Phone: ["..."], "Options[0].Unit": ["..."] } -> { phone: "...", "options[0].unit": "..." }
export function getFieldErrors(error) {
  const errors = axios.isAxiosError(error) ? error.response?.data?.errors : null
  if (!errors) return {}
  return Object.fromEntries(
    Object.entries(errors).map(([key, messages]) => [key.replace(/(^|\.)([A-Z])/g, (_, dot, c) => dot + c.toLowerCase()), messages[0]]),
  )
}

export const isNetworkError = (error) => axios.isAxiosError(error) && !error.response
