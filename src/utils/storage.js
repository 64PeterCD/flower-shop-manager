// Đọc / ghi JSON trong localStorage (hoặc sessionStorage) an toàn: bị chặn (chế độ riêng tư) hay dữ liệu hỏng thì bỏ qua.

export function readJson(key, fallback = null, store = localStorage) {
  try {
    const raw = store.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeJson(key, value, store = localStorage) {
  try {
    if (value === null || value === undefined) store.removeItem(key)
    else store.setItem(key, JSON.stringify(value))
  } catch {
    // Hết chỗ / bị chặn: dữ liệu chỉ không được nhớ sau khi tải lại.
  }
}

export const STORAGE_KEYS = {
  auth: 'sachoa.chushop',
  menu: 'sachoa.banggia',
  cart: 'sachoa.gio',
  customer: 'sachoa.khach',
  lastOrder: 'sachoa.donvuagui',
  myOrders: 'sachoa.don',
  slip: 'sachoa.phieunhap',
}
