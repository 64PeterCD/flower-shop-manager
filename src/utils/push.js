import { forgetPushDevice, getPushKey, savePushDevice } from '../api/push.js'

// Thông báo đơn mới trên máy chủ shop (chuẩn Web Push): trình duyệt tự hiện thông báo kể cả khi đã tắt trang.
// Android: Chrome bật được ngay. iPhone: phải thêm web ra màn hình chính rồi mở từ biểu tượng đó (iOS 16.4 trở lên).

const SW_URL = '/sw.js'

const ua = () => navigator.userAgent

export const isIos = () => /iPad|iPhone|iPod/.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

// Trình duyệt bên trong app Zalo, Facebook, Messenger, Instagram không nhận được thông báo.
const isInAppBrowser = () => /Zalo|FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger/i.test(ua())

const supported = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

// Tình trạng trên máy này: 'in-app' | 'ios-install' | 'unsupported' | 'denied' | 'off' | 'on'
export async function readPushState() {
  if (isInAppBrowser()) return 'in-app'
  if (!supported()) return isIos() && !isStandalone() ? 'ios-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  const subscription = await currentSubscription()
  return subscription && Notification.permission === 'granted' ? 'on' : 'off'
}

export async function currentSubscription() {
  if (!supported()) return null
  const registration = await navigator.serviceWorker.getRegistration('/')
  return registration ? registration.pushManager.getSubscription() : null
}

// Bấm "Bật thông báo". Phải gọi ngay trong lúc bấm (Safari chỉ hỏi quyền khi người dùng vừa bấm).
export async function enablePush() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'

  const registration = await navigator.serviceWorker.register(SW_URL, { scope: '/' })
  await navigator.serviceWorker.ready
  const { publicKey } = await getPushKey()
  let subscription = await registration.pushManager.getSubscription()
  if (subscription && !sameKey(subscription, publicKey)) {
    await subscription.unsubscribe() // máy chủ đã đổi khóa: đăng ký lại
    subscription = null
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromBase64Url(publicKey) })
  await savePushDevice(deviceBody(subscription))
  return 'on'
}

// Bấm "Tắt trên máy này".
export async function disablePush() {
  const subscription = await currentSubscription()
  if (!subscription) return
  await forgetPushDevice(subscription.endpoint).catch(() => {})
  await subscription.unsubscribe()
}

// Mỗi lần mở trang quản lý: báo lại cho máy chủ máy này vẫn nhận (máy chủ có thể đã xóa sau khi đổi mật khẩu).
export async function resyncPush() {
  try {
    if (!supported() || Notification.permission !== 'granted') return
    await navigator.serviceWorker.register(SW_URL, { scope: '/' }) // cập nhật sw.js nếu có bản mới
    const subscription = await currentSubscription()
    if (!subscription) return
    const { publicKey } = await getPushKey()
    if (!sameKey(subscription, publicKey)) {
      await subscription.unsubscribe() // khóa cũ không dùng được nữa; trang sẽ hiện lại nút Bật thông báo
      return
    }
    await savePushDevice(deviceBody(subscription))
  } catch {
    // lỗi mạng: lần mở sau thử lại
  }
}

// Đăng xuất: máy này thôi nhận thông báo đơn. Gọi trước khi xóa phiên, truyền token vào.
export async function forgetThisDevice(token) {
  try {
    const subscription = await currentSubscription()
    if (!subscription) return
    const { endpoint } = subscription
    await subscription.unsubscribe()
    await forgetPushDevice(endpoint, token)
  } catch {
    // không sao: máy chủ tự xóa máy này khi gửi thông báo không tới
  }
}

function deviceBody(subscription) {
  const { endpoint, keys } = subscription.toJSON()
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth, label: deviceLabel() }
}

// "Chrome trên Android", "Safari trên iPhone"... để chủ shop nhận ra máy trong danh sách.
function deviceLabel() {
  const text = ua()
  const browser = /CocCoc/.test(text)
    ? 'Cốc Cốc'
    : /SamsungBrowser/.test(text)
      ? 'Samsung Internet'
      : /Edg\//.test(text)
        ? 'Edge'
        : /Firefox|FxiOS/.test(text)
          ? 'Firefox'
          : /Chrome|CriOS/.test(text)
            ? 'Chrome'
            : /Safari/.test(text)
              ? 'Safari'
              : 'Trình duyệt'
  const device = /iPad/.test(text) ? 'iPad' : isIos() ? 'iPhone' : /Android/.test(text) ? 'Android' : /Windows/.test(text) ? 'máy tính Windows' : /Mac OS/.test(text) ? 'máy Mac' : 'máy tính'
  return `${browser} trên ${device}`
}

function sameKey(subscription, publicKey) {
  const current = subscription.options?.applicationServerKey
  if (!current) return true // trình duyệt không cho xem khóa: coi như đúng
  return toBase64Url(new Uint8Array(current)) === publicKey.replace(/=+$/, '')
}

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

function toBase64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
