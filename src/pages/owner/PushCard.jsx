import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import usePush from '../../hooks/usePush.js'
import { formatDateTime } from '../../utils/format.js'
import { isIos } from '../../utils/push.js'

const LATER_KEY = 'sachoa.thong-bao-de-sau'
const LATER_DAYS = 3

const laterUntil = () => Number(localStorage.getItem(LATER_KEY) ?? 0)

// Hướng dẫn theo từng tình trạng của máy đang dùng.
function Steps({ state }) {
  if (state === 'ios-install') {
    return (
      <ol className="push-steps">
        <li>
          Mở trang này bằng <strong>Safari</strong>, bấm nút <strong>Chia sẻ</strong> (ô vuông có mũi tên lên).
        </li>
        <li>
          Chọn <strong>Thêm vào MH chính</strong> rồi bấm <strong>Thêm</strong>.
        </li>
        <li>
          Mở web bằng biểu tượng <strong>Phụng Tiên</strong> mới có trên màn hình, đăng nhập lại, vào mục <strong>Shop</strong> và bấm <strong>Bật thông báo</strong>.
        </li>
      </ol>
    )
  }
  if (state === 'in-app') {
    return (
      <p>
        Bạn đang mở web bên trong Zalo hoặc Facebook nên không bật được. Bấm nút <strong>⋯</strong> ở góc trên, chọn <strong>Mở bằng trình duyệt</strong> (Chrome hoặc Safari),
        đăng nhập rồi bật ở đó.
      </p>
    )
  }
  if (state === 'denied') {
    return isIos() ? (
      <p>
        Máy đang chặn thông báo của web này. Vào <strong>Cài đặt</strong> của iPhone, chọn <strong>Thông báo</strong>, tìm <strong>Phụng Tiên</strong> và bật <strong>Cho phép thông báo</strong>.
      </p>
    ) : (
      <p>
        Máy đang chặn thông báo của web này. Bấm biểu tượng <strong>ổ khóa</strong> (hoặc <strong>⋮</strong>) cạnh địa chỉ web, chọn <strong>Quyền</strong> hoặc <strong>Cài đặt trang web</strong>,
        bật <strong>Thông báo</strong> rồi tải lại trang.
      </p>
    )
  }
  if (state === 'unsupported') {
    return <p>Trình duyệt này chưa nhận được thông báo. Dùng Chrome trên điện thoại Android, hoặc iPhone đã cập nhật iOS 16.4 trở lên.</p>
  }
  return null
}

// Mục "Thông báo đơn mới" trong trang Shop: bật, gửi thử, tắt, xem các máy đang nhận.
export function PushSettings() {
  const { state, devices, busy, notice, enable, disable, test } = usePush({ withDevices: true })

  return (
    <section id="thong-bao" className="panel settings-section" aria-labelledby="push-title">
      <h2 id="push-title" className="editor__title">
        <Icon name="bell" size={20} /> Thông báo đơn mới
      </h2>
      <p>Khách vừa đặt là điện thoại hiện thông báo (có tiếng), kể cả khi không mở web. Bấm vào thông báo là mở đúng đơn.</p>

      {state === 'on' && (
        <p className="notice">
          <Icon name="check" size={20} /> Máy này đang nhận thông báo đơn mới.
        </p>
      )}
      {state !== 'on' && state !== 'off' && state !== 'loading' && (
        <div className="notice notice--warn push-help">
          <Steps state={state} />
        </div>
      )}

      <div className="settings-actions">
        {state === 'off' && (
          <button type="button" className="btn btn--primary" disabled={busy} onClick={enable}>
            <Icon name="bell" size={18} /> {busy ? 'Đang bật...' : 'Bật thông báo trên máy này'}
          </button>
        )}
        {state === 'on' && (
          <>
            <button type="button" className="btn btn--primary" disabled={busy} onClick={test}>
              <Icon name="bell" size={18} /> Gửi thử một thông báo
            </button>
            <button type="button" className="link-button" disabled={busy} onClick={disable}>
              Tắt trên máy này
            </button>
          </>
        )}
      </div>

      {notice && (
        <p className={notice.tone === 'error' ? 'field__error' : 'form-ok'} role={notice.tone === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </p>
      )}

      {devices?.length > 0 && (
        <div className="push-devices">
          <p className="settings-subtitle">Đang báo tới {devices.length} máy</p>
          <ul>
            {devices.map((device) => (
              <li key={device.id}>
                <Icon name="phone" size={18} />
                <span>
                  {device.label ?? 'Máy không rõ tên'}
                  {device.thisDevice && <strong> (máy này)</strong>}
                  <small>{device.lastSentAt ? `Báo gần nhất ${formatDateTime(device.lastSentAt)}` : `Bật từ ${formatDateTime(device.createdAt)}`}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="muted">Mỗi máy bật một lần. Nên bật trên điện thoại chủ shop và máy của người trực shop.</p>
    </section>
  )
}

// Lời nhắc đầu trang Đơn hàng khi máy này chưa bật thông báo. "Để sau" ẩn 3 ngày.
export function PushReminder() {
  const { state, busy, notice, enable } = usePush()
  const [hidden, setHidden] = useState(() => laterUntil() > Date.now())

  if (hidden || !['off', 'ios-install', 'in-app'].includes(state)) {
    return notice?.tone === 'ok' ? (
      <p className="form-ok push-reminder__ok" role="status">
        {notice.text}
      </p>
    ) : null
  }

  function later() {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now() + LATER_DAYS * 86_400_000))
    } catch {
      // không nhớ được thì chỉ ẩn lần này
    }
    setHidden(true)
  }

  return (
    <div className="push-reminder" role="region" aria-label="Bật thông báo đơn mới">
      <Icon name="bell" size={26} />
      <div className="push-reminder__body">
        <p className="push-reminder__title">Cho máy này báo khi có đơn mới</p>
        {state === 'off' ? <p>Không cần mở web vẫn biết có khách đặt, bấm thông báo là mở đúng đơn.</p> : <Steps state={state} />}
        {notice?.tone === 'error' && (
          <p className="field__error" role="alert">
            {notice.text}
          </p>
        )}
        <div className="push-reminder__actions">
          {state === 'off' && (
            <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={enable}>
              {busy ? 'Đang bật...' : 'Bật thông báo'}
            </button>
          )}
          <button type="button" className="link-button" onClick={later}>
            Để sau
          </button>
        </div>
      </div>
    </div>
  )
}
