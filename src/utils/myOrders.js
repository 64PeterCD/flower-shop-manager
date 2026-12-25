// Nhớ các đơn khách vừa đặt trên máy này (mã đơn + mã theo dõi) để lần sau mở web có lối quay lại trang theo dõi.
// Chỉ nhớ khi khách đồng ý "nhớ trên máy này"; tự bỏ sau ngày nhận hoa vài hôm.
import { addDaysIso, todayIso } from './format.js'
import { readJson, STORAGE_KEYS, writeJson } from './storage.js'

const KEEP_DAYS_AFTER = 3
const MAX_ORDERS = 5

const stillFresh = (order) => typeof order?.token === 'string' && typeof order?.date === 'string' && addDaysIso(order.date, KEEP_DAYS_AFTER) >= todayIso()

export function recentOrders() {
  const saved = readJson(STORAGE_KEYS.myOrders, [])
  return Array.isArray(saved) ? saved.filter(stillFresh) : []
}

export function rememberOrder({ code, trackingToken, deliveryDate }) {
  if (!trackingToken) return
  const others = recentOrders().filter((order) => order.token !== trackingToken)
  writeJson(STORAGE_KEYS.myOrders, [{ code, token: trackingToken, date: deliveryDate }, ...others].slice(0, MAX_ORDERS))
}

export function forgetOrder(token) {
  const left = recentOrders().filter((order) => order.token !== token)
  writeJson(STORAGE_KEYS.myOrders, left.length > 0 ? left : null)
}

// Link theo dõi đầy đủ để chép gửi qua Zalo.
export const trackUrl = (token) => `${window.location.origin}/don/${token}`
