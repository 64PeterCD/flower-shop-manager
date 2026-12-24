import { useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { assetUrl, getErrorMessage, getFieldErrors } from '../../api/client.js'
import { uploadImage } from '../../api/products.js'
import { getShop, updateShop } from '../../api/shop.js'
import ApiState from '../../components/ApiState.jsx'
import BrandMark from '../../components/BrandMark.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import Switch from '../../components/Switch.jsx'
import VietQr from '../../components/VietQr.jsx'
import useApi from '../../hooks/useApi.js'
import useAuth from '../../hooks/useAuth.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { copyText, zaloLink } from '../../utils/contact.js'
import { focusFirstInvalid } from '../../utils/focus.js'
import { formatPhone } from '../../utils/format.js'
import { resizeImage } from '../../utils/image.js'
import { readJson, STORAGE_KEYS, writeJson } from '../../utils/storage.js'
import { defaultPolicy } from '../../utils/policy.js'
import { BANKS } from '../../utils/vietqr.js'
import { compactErrors, normalizePhone, validateNewPassword, validatePhone } from '../../utils/validators.js'
import { PushSettings } from './PushCard.jsx'

const TEXT_FIELDS = ['name', 'tagline', 'phone', 'zaloPhone', 'facebookUrl', 'address', 'mapUrl', 'openingHours', 'deliveryNote', 'logoUrl', 'paymentQrUrl', 'paymentInfo', 'bankBin', 'bankAccount', 'highlights', 'policy']

// Bản bảng giá đã lưu trên máy cũng đổi theo, để tên shop trên tiêu đề / thanh bên cập nhật ngay.
function rememberShop(shop) {
  const cached = readJson(STORAGE_KEYS.menu)
  if (cached?.data) writeJson(STORAGE_KEYS.menu, { ...cached, data: { ...cached.data, shop } })
  window.dispatchEvent(new Event('sachoa:shop'))
}

// Thông tin shop khách thấy trên bảng giá, link gửi khách, bật / tắt nhận đơn, mã QR nhận tiền, mật khẩu chủ shop.
export default function ShopSettings() {
  const { newCount } = useOutletContext()
  usePageTitle('Shop', newCount > 0 ? `(${newCount})` : '')
  const { data, loading, error, reload } = useApi(getShop)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Thông tin shop</h1>
          <p className="page-head__sub">Những gì khách thấy ở đầu bảng giá, và cách gửi bảng giá cho khách.</p>
        </div>
      </div>
      <ShareLink shopName={data?.name} />
      <section className="panel settings-section" aria-labelledby="home-title">
        <h2 id="home-title" className="editor__title">
          <Icon name="camera" size={20} /> Trang chủ
        </h2>
        <p className="muted">Đổi ảnh bìa theo mùa, thêm lời khách nói và ảnh các mẫu shop đã làm.</p>
        <div className="settings-actions">
          <Link to="/quan-ly/trang-chu" className="btn btn--dark btn--sm">
            Sửa trang chủ <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
      <PushSettings />
      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {data && <ShopForm key={data.updatedAt ?? 'shop'} shop={data} />}
      <Account />
    </>
  )
}

function ShareLink({ shopName }) {
  const [copied, setCopied] = useState('')
  const url = `${window.location.origin}/`
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  const invite = `${shopName ?? 'Shop hoa'} gửi bạn bảng giá hoa hôm nay. Bấm vào để xem giá và đặt hoa, không cần tải app: ${url}`

  async function copy(text, what) {
    setCopied((await copyText(text)) ? what : 'loi')
  }

  return (
    <section className="panel settings-section" aria-labelledby="share-title">
      <h2 id="share-title" className="editor__title">
        <Icon name="link" size={20} /> Link bảng giá cho khách
      </h2>
      <p className="share-url">{url}</p>
      {local && (
        <p className="notice notice--warn">
          Đang mở bằng “localhost” nên link này chỉ chạy trên máy này. Khi đưa app lên mạng (tên miền của shop), link sẽ đổi theo.
        </p>
      )}
      <p className="muted">Gửi link qua Zalo, Facebook hoặc in mã QR dán ở quầy. Khách mở là thấy giá, chọn hoa và gửi đơn, không cần tài khoản.</p>
      <div className="settings-actions">
        <button type="button" className="btn btn--dark btn--sm" onClick={() => copy(url, 'link')}>
          <Icon name="copy" size={18} /> Chép link
        </button>
        <button type="button" className="btn btn--light btn--sm" onClick={() => copy(invite, 'loi-moi')}>
          <Icon name="chat" size={18} /> Chép lời mời kèm link
        </button>
        <a href="/" target="_blank" rel="noreferrer" className="btn btn--light btn--sm">
          <Icon name="eye" size={18} /> Xem như khách
        </a>
      </div>
      <p className="form-ok" role="status">
        {copied === 'link' && 'Đã chép link.'}
        {copied === 'loi-moi' && 'Đã chép lời mời, dán vào Zalo / Facebook để gửi.'}
        {copied === 'loi' && 'Máy không cho chép tự động, hãy giữ ngón tay lên link ở trên để chép.'}
      </p>
    </section>
  )
}

// Điểm Google: trống, hoặc 1 đến 5 với tối đa một số lẻ (4,8).
function ratingError(text) {
  const value = text.trim().replace(',', '.')
  if (!value) return ''
  return /^\d(\.\d)?$/.test(value) && Number(value) >= 1 && Number(value) <= 5 ? '' : 'Nhập điểm từ 1 đến 5, vd 4,8.'
}

function ShopForm({ shop }) {
  const initial = () => ({
    ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, shop[name] ?? ''])),
    acceptingOrders: shop.acceptingOrders,
    deliveryEnabled: shop.deliveryEnabled,
    googleRating: shop.googleRating == null ? '' : String(shop.googleRating).replace('.', ','),
    googleReviewCount: shop.googleReviewCount == null ? '' : String(shop.googleReviewCount),
  })
  const [form, setForm] = useState(initial)
  const [saved, setSaved] = useState(initial) // bản đã lưu trên server: công tắc chỉ gửi kèm bản này, không gửi chữ đang gõ dở
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ text: '', bad: false })
  const [saving, setSaving] = useState(false)
  const [paymentMessage, setPaymentMessage] = useState({ text: '', bad: false })
  const qrInput = useRef(null)
  const logoInput = useRef(null)
  const [logoMessage, setLogoMessage] = useState({ text: '', bad: false })

  const onInput = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  function bodyOf(values) {
    return {
      name: values.name.trim(),
      tagline: values.tagline.trim() || null,
      phone: normalizePhone(values.phone) ?? (values.phone.trim() || null),
      zaloPhone: normalizePhone(values.zaloPhone) ?? (values.zaloPhone.trim() || null),
      address: values.address.trim() || null,
      mapUrl: values.mapUrl.trim() || null,
      facebookUrl: values.facebookUrl.trim() || null,
      openingHours: values.openingHours.trim() || null,
      deliveryNote: values.deliveryNote.trim() || null,
      logoUrl: values.logoUrl || null,
      paymentQrUrl: values.paymentQrUrl || null,
      paymentInfo: values.paymentInfo.trim() || null,
      bankBin: values.bankBin || null,
      bankAccount: values.bankAccount.replace(/\s/g, '') || null,
      highlights: values.highlights.trim() || null,
      policy: values.policy.trim() || null,
      googleRating: values.googleRating.trim() ? Number(values.googleRating.trim().replace(',', '.')) : null,
      googleReviewCount: values.googleReviewCount.trim() ? Number(values.googleReviewCount.replace(/\D/g, '')) : null,
      acceptingOrders: values.acceptingOrders,
      deliveryEnabled: values.deliveryEnabled,
    }
  }

  async function save(values, successText, report = setMessage) {
    setSaving(true)
    report({ text: '', bad: false })
    try {
      rememberShop(await updateShop(bodyOf(values)))
      setSaved(values)
      report({ text: successText, bad: false })
      return true
    } catch (failure) {
      setErrors(getFieldErrors(failure))
      report({ text: getErrorMessage(failure), bad: true })
      return false
    } finally {
      setSaving(false)
    }
  }

  // Công tắc lưu ngay (không cần bấm Lưu), lỗi thì trả công tắc về như cũ.
  async function toggle(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    const label = name === 'acceptingOrders' ? (value ? 'Đã mở nhận đơn online.' : 'Đã tạm ngưng nhận đơn online.') : value ? 'Đã bật giao tận nơi.' : 'Đã tắt giao tận nơi.'
    if (!(await save({ ...saved, [name]: value }, label))) setForm((current) => ({ ...current, [name]: !value }))
  }

  // Ảnh QR và thông tin chuyển khoản lưu riêng, không kéo theo chữ đang gõ dở ở khung dưới.
  async function savePayment(changes, successText) {
    const ok = await save({ ...saved, ...changes }, successText, setPaymentMessage)
    if (ok) setForm((current) => ({ ...current, ...changes }))
  }

  function saveBank() {
    const bankAccount = form.bankAccount.replace(/\s/g, '')
    if (Boolean(form.bankBin) !== Boolean(bankAccount) || (bankAccount && !/^[A-Za-z0-9]{4,19}$/.test(bankAccount))) {
      setPaymentMessage({ text: 'Chọn ngân hàng và nhập số tài khoản 4 đến 19 ký tự, hoặc để trống cả hai.', bad: true })
      return
    }
    savePayment({ bankBin: form.bankBin, bankAccount }, bankAccount ? 'Đã lưu. Hãy quét thử mã bên dưới.' : 'Đã bỏ tài khoản.')
  }

  async function pickQr(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // chọn lại đúng ảnh đó vẫn nhận
    if (!file) return
    setSaving(true)
    setPaymentMessage({ text: 'Đang tải ảnh...', bad: false })
    try {
      const url = await uploadImage(await resizeImage(file, 1200, 0.92))
      await savePayment({ paymentQrUrl: url }, 'Đã lưu mã QR. Khách mua tại shop sẽ thấy mã này.')
    } catch (failure) {
      setPaymentMessage({ text: getErrorMessage(failure), bad: true })
      setSaving(false)
    }
  }

  async function saveLogo(logoUrl, successText) {
    if (await save({ ...saved, logoUrl }, successText, setLogoMessage)) setForm((current) => ({ ...current, logoUrl }))
  }

  async function pickLogo(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setSaving(true)
    setLogoMessage({ text: 'Đang tải ảnh...', bad: false })
    try {
      await saveLogo(await uploadImage(await resizeImage(file, 400, 0.92)), 'Đã đổi logo.')
    } catch (failure) {
      setLogoMessage({ text: getErrorMessage(failure), bad: true })
      setSaving(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const found = compactErrors({
      name: form.name.trim() ? '' : 'Vui lòng nhập tên shop.',
      phone: form.phone.trim() ? validatePhone(form.phone) : '',
      zaloPhone: form.zaloPhone.trim() ? validatePhone(form.zaloPhone, 'số Zalo') : '',
      googleRating: ratingError(form.googleRating),
      googleReviewCount: form.googleReviewCount.trim() && !/^\d{1,7}$/.test(form.googleReviewCount.trim()) ? 'Chỉ nhập số, vd 25.' : '',
    })
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(found, ['name', 'phone', 'zaloPhone', 'googleRating', 'googleReviewCount'])
      return
    }
    save(form, 'Đã lưu thông tin shop. Khách mở lại bảng giá là thấy.')
  }

  return (
    <>
      <section className="panel settings-section" aria-labelledby="logo-title">
        <h2 id="logo-title" className="editor__title">
          <Icon name="camera" size={20} /> Logo của shop
        </h2>
        <div className="logo-row">
          <BrandMark size={84} logo={form.logoUrl} />
          <p className="muted">Hiện ở đầu bảng giá khách xem và trong trang quản lý. Ảnh vuông là đẹp nhất.</p>
        </div>
        <input ref={logoInput} type="file" accept="image/*" hidden onChange={pickLogo} />
        <div className="settings-actions">
          <button type="button" className="btn btn--dark btn--sm" disabled={saving} onClick={() => logoInput.current?.click()}>
            <Icon name="camera" size={18} /> {form.logoUrl ? 'Đổi logo' : 'Chọn ảnh logo'}
          </button>
          {form.logoUrl && (
            <button type="button" className="link-button" disabled={saving} onClick={() => saveLogo('', 'Đã dùng lại hình mặc định.')}>
              Dùng hình mặc định
            </button>
          )}
        </div>
        {logoMessage.text && (
          <p className={logoMessage.bad ? 'field__error' : 'form-ok'} role={logoMessage.bad ? 'alert' : 'status'}>
            {logoMessage.text}
          </p>
        )}
      </section>

      <section className="panel settings-section" aria-labelledby="orders-title">
        <h2 id="orders-title" className="editor__title">
          <Icon name="bag" size={20} /> Nhận đơn online
        </h2>
        <Switch
          id="acceptingOrders"
          checked={form.acceptingOrders}
          disabled={saving}
          onChange={(value) => toggle('acceptingOrders', value)}
          label="Cho khách gửi đơn"
          onText="Đang nhận đơn. Tắt khi nghỉ bán hoặc quá tải (khách vẫn xem được giá)."
          offText="Đang tạm ngưng: khách chỉ xem giá, có nút gọi shop."
        />
        <Switch
          id="deliveryEnabled"
          checked={form.deliveryEnabled}
          disabled={saving}
          onChange={(value) => toggle('deliveryEnabled', value)}
          label="Giao tận nơi"
          onText="Khách chọn được lấy tại shop hoặc giao tận nơi."
          offText="Khách chỉ chọn được tới shop lấy."
        />
      </section>

      <section className="panel settings-section" aria-labelledby="payment-title">
        <h2 id="payment-title" className="editor__title">
          <Icon name="tag" size={20} /> Nhận tiền chuyển khoản
        </h2>
        <p className="muted">
          Chọn ngân hàng và nhập số tài khoản: khách đặt tại shop sẽ có mã QR điền sẵn số tiền và mã đơn. Để trống hết thì khách được báo trả tiền mặt.
        </p>
        <div className="form__row">
          <Field id="bankBin" label="Ngân hàng">
            <select id="bankBin" name="bankBin" value={form.bankBin} onChange={onInput}>
              <option value="">Chưa chọn</option>
              {BANKS.map(([bin, name]) => (
                <option key={bin} value={bin}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="bankAccount" label="Số tài khoản">
            <input id="bankAccount" name="bankAccount" inputMode="numeric" autoComplete="off" maxLength={24} value={form.bankAccount} onChange={onInput} />
          </Field>
        </div>
        <div className="settings-actions">
          <button type="button" className="btn btn--dark btn--sm" disabled={saving} onClick={saveBank}>
            Lưu tài khoản
          </button>
        </div>
        {saved.bankBin && saved.bankAccount && (
          <>
            <VietQr bin={saved.bankBin} account={saved.bankAccount} className="qr-preview" />
            <p className="notice notice--warn">
              Quét thử bằng app ngân hàng và kiểm tra <strong>đúng tên chủ tài khoản của bạn</strong> trước khi cho khách dùng (không cần chuyển tiền).
            </p>
          </>
        )}
        <p className="muted">Ngân hàng không có trong danh sách (hoặc dùng ví điện tử) thì tải ảnh QR của bạn lên thay; ảnh này không điền sẵn số tiền.</p>
        {form.paymentQrUrl && <img className="qr-preview" src={assetUrl(form.paymentQrUrl)} alt="Mã QR nhận tiền đang dùng" />}
        <input ref={qrInput} type="file" accept="image/*" hidden onChange={pickQr} />
        <div className="settings-actions">
          <button type="button" className="btn btn--dark btn--sm" disabled={saving} onClick={() => qrInput.current?.click()}>
            <Icon name="camera" size={18} /> {form.paymentQrUrl ? 'Đổi ảnh QR' : 'Chọn ảnh QR'}
          </button>
          {form.paymentQrUrl && (
            <button
              type="button"
              className="link-button link-button--danger"
              disabled={saving}
              onClick={() => window.confirm('Bỏ mã QR này?') && savePayment({ paymentQrUrl: '' }, 'Đã bỏ mã QR.')}
            >
              Bỏ mã QR
            </button>
          )}
        </div>
        <Field id="paymentInfo" label="Ghi chú chuyển khoản (không bắt buộc)" hint="vd: tên chủ tài khoản, để khách đối chiếu.">
          <textarea id="paymentInfo" name="paymentInfo" rows={2} maxLength={200} value={form.paymentInfo} onChange={onInput} />
        </Field>
        <div className="settings-actions">
          <button type="button" className="btn btn--light btn--sm" disabled={saving} onClick={() => savePayment({ paymentInfo: form.paymentInfo }, 'Đã lưu ghi chú.')}>
            Lưu ghi chú
          </button>
        </div>
        {paymentMessage.text && (
          <p className={paymentMessage.bad ? 'field__error' : 'form-ok'} role={paymentMessage.bad ? 'alert' : 'status'}>
            {paymentMessage.text}
          </p>
        )}
      </section>

      <form className="panel settings-section" onSubmit={submit} noValidate aria-labelledby="info-title">
        <h2 id="info-title" className="editor__title">
          <Icon name="store" size={20} /> Khách thấy gì ở đầu bảng giá
        </h2>
        <Field id="name" label="Tên shop" error={errors.name}>
          <input id="name" name="name" maxLength={80} value={form.name} onChange={onInput} />
        </Field>
        <Field id="tagline" label="Câu chào ngắn">
          <input id="tagline" name="tagline" maxLength={120} placeholder="vd: Hoa tươi về mỗi sáng" value={form.tagline} onChange={onInput} />
        </Field>
        <div className="form__row">
          <Field id="phone" label="Số điện thoại shop" error={errors.phone}>
            <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={onInput} />
          </Field>
          <Field id="zaloPhone" label="Số Zalo (nếu khác)" error={errors.zaloPhone} hint="Để trống là dùng số điện thoại shop.">
            <input id="zaloPhone" name="zaloPhone" type="tel" inputMode="tel" maxLength={20} value={form.zaloPhone} onChange={onInput} />
          </Field>
        </div>
        <Field
          id="facebookUrl"
          label="Link Facebook của shop"
          error={errors.facebookUrl}
          hint="Mở trang Facebook của shop, chép địa chỉ rồi dán vào đây. Khách sẽ có nút nhắn Messenger cho shop."
        >
          <input id="facebookUrl" name="facebookUrl" type="url" inputMode="url" maxLength={300} placeholder="facebook.com/phung.tien.31" value={form.facebookUrl} onChange={onInput} />
        </Field>
        <Field id="address" label="Địa chỉ" error={errors.address}>
          <input id="address" name="address" maxLength={200} value={form.address} onChange={onInput} />
        </Field>
        <Field id="mapUrl" label="Link Google Maps của shop" error={errors.mapUrl} hint="Mở shop trên Google Maps, bấm Chia sẻ, chép link rồi dán vào đây. Khách sẽ có nút Chỉ đường.">
          <input id="mapUrl" name="mapUrl" type="url" inputMode="url" maxLength={500} placeholder="https://maps.app.goo.gl/..." value={form.mapUrl} onChange={onInput} />
        </Field>
        <Field id="openingHours" label="Giờ mở cửa" error={errors.openingHours}>
          <input id="openingHours" name="openingHours" maxLength={120} placeholder="vd: 6:30 – 21:00 mỗi ngày" value={form.openingHours} onChange={onInput} />
        </Field>
        <Field id="deliveryNote" label="Ghi chú giao hàng" error={errors.deliveryNote}>
          <textarea id="deliveryNote" name="deliveryNote" rows={2} maxLength={300} placeholder="vd: Giao trong xã miễn phí, xa hơn 15.000đ" value={form.deliveryNote} onChange={onInput} />
        </Field>

        <h3 className="settings-subtitle">Cam kết, đánh giá và chính sách</h3>
        <Field id="highlights" label="Cam kết hiện cạnh nút đặt hoa (mỗi dòng một ý, tối đa 4 dòng)" error={errors.highlights} hint="Để trống thì khách thấy: đặt không cần tài khoản, shop gọi xác nhận trước, nhận tại shop hoặc giao tận nơi.">
          <textarea id="highlights" name="highlights" rows={3} maxLength={300} placeholder={'vd: Tặng thiệp viết tay miễn phí\nGiao trong xã miễn phí'} value={form.highlights} onChange={onInput} />
        </Field>
        <div className="form__row">
          <Field id="googleRating" label="Điểm đánh giá trên Google" error={errors.googleRating} hint="Xem trên Google Maps của shop, vd 4,8. Để trống thì không hiện.">
            <input id="googleRating" name="googleRating" inputMode="decimal" maxLength={3} placeholder="vd: 4,8" value={form.googleRating} onChange={onInput} />
          </Field>
          <Field id="googleReviewCount" label="Số lượt đánh giá" error={errors.googleReviewCount}>
            <input id="googleReviewCount" name="googleReviewCount" inputMode="numeric" maxLength={7} placeholder="vd: 25" value={form.googleReviewCount} onChange={onInput} />
          </Field>
        </div>
        <Field id="policy" label="Chính sách đặt hoa, đổi hoa, bảo mật" error={errors.policy} hint="Dòng bắt đầu bằng ## là tiêu đề, bằng - là một ý. Để trống thì khách thấy bản mẫu.">
          <textarea id="policy" name="policy" rows={10} maxLength={6000} value={form.policy} onChange={onInput} />
        </Field>
        <p className="settings-links">
          {!form.policy.trim() && (
            <button type="button" className="link-button" onClick={() => setForm((current) => ({ ...current, policy: defaultPolicy({ ...shop, ...bodyOf(current) }) }))}>
              Chép bản mẫu vào ô để sửa
            </button>
          )}
          <Link to="/chinh-sach" target="_blank">
            Xem trang chính sách khách thấy
          </Link>
        </p>

        {(form.zaloPhone || form.phone) && normalizePhone(form.zaloPhone || form.phone) && (
          <p className="muted">
            Nút Zalo trên bảng giá sẽ mở{' '}
            <a href={zaloLink(normalizePhone(form.zaloPhone || form.phone))} target="_blank" rel="noreferrer">
              Zalo {formatPhone(normalizePhone(form.zaloPhone || form.phone))}
            </a>
            .
          </p>
        )}
        <div className="settings-actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </div>
        {message.text && (
          <p className={message.bad ? 'field__error' : 'form-ok'} role={message.bad ? 'alert' : 'status'}>
            {message.text}
          </p>
        )}
      </form>
    </>
  )
}

function Account() {
  const { user, changePassword, logout, logoutEverywhere } = useAuth()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ text: '', bad: false })
  const [busy, setBusy] = useState(false)

  const onInput = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const found = compactErrors({
      currentPassword: form.currentPassword ? '' : 'Vui lòng nhập mật khẩu đang dùng.',
      newPassword: validateNewPassword(form.newPassword),
      confirm: form.confirm === form.newPassword ? '' : 'Hai lần nhập mật khẩu mới chưa giống nhau.',
    })
    setErrors(found)
    setMessage({ text: '', bad: false })
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(found, ['currentPassword', 'newPassword', 'confirm'])
      return
    }
    setBusy(true)
    try {
      await changePassword(form.currentPassword, form.newPassword)
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
      setMessage({ text: 'Đã đổi mật khẩu. Các máy khác đang đăng nhập sẽ phải đăng nhập lại.', bad: false })
    } catch (failure) {
      setErrors(getFieldErrors(failure))
      setMessage({ text: getErrorMessage(failure), bad: true })
    } finally {
      setBusy(false)
    }
  }

  async function signOutEverywhere() {
    if (!window.confirm('Đăng xuất trên mọi máy (kể cả máy này)? Dùng khi mất điện thoại hoặc lỡ đăng nhập ở máy người khác.')) return
    setBusy(true)
    try {
      await logoutEverywhere()
    } catch (failure) {
      setMessage({ text: getErrorMessage(failure), bad: true })
      setBusy(false)
    }
  }

  return (
    <section className="panel settings-section" aria-labelledby="account-title">
      <h2 id="account-title" className="editor__title">
        <Icon name="user" size={20} /> Tài khoản chủ shop
      </h2>
      <p>
        <strong>{user?.displayName}</strong> · đăng nhập bằng số {formatPhone(user?.phone)}
      </p>

      <details className="calc">
        <summary>Đổi mật khẩu</summary>
        <form className="settings-password" onSubmit={submit} noValidate>
          <Field id="currentPassword" label="Mật khẩu đang dùng" error={errors.currentPassword}>
            <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={onInput} />
          </Field>
          <Field id="newPassword" label="Mật khẩu mới" error={errors.newPassword} hint="Ít nhất 6 ký tự.">
            <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" value={form.newPassword} onChange={onInput} />
          </Field>
          <Field id="confirm" label="Nhập lại mật khẩu mới" error={errors.confirm}>
            <PasswordInput id="confirm" name="confirm" autoComplete="new-password" value={form.confirm} onChange={onInput} />
          </Field>
          <button type="submit" className="btn btn--dark" disabled={busy}>
            {busy ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </button>
        </form>
      </details>

      {message.text && (
        <p className={message.bad ? 'field__error' : 'form-ok'} role={message.bad ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      <div className="settings-actions">
        <button type="button" className="btn btn--light" onClick={logout}>
          <Icon name="logout" size={18} /> Đăng xuất
        </button>
        <button type="button" className="link-button link-button--danger" disabled={busy} onClick={signOutEverywhere}>
          Đăng xuất mọi máy
        </button>
      </div>
    </section>
  )
}
