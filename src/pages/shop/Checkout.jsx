import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage, getFieldErrors } from '../../api/client.js'
import { createOrder } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import DateField from '../../components/DateField.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import QuantityStepper from '../../components/QuantityStepper.jsx'
import useCart from '../../hooks/useCart.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { focusFirstInvalid } from '../../utils/focus.js'
import { addDaysIso, formatDate, formatPrice, friendlyDate, isoFromVn, todayIso } from '../../utils/format.js'
import { readJson, STORAGE_KEYS, writeJson } from '../../utils/storage.js'
import { compactErrors, normalizePhone, validatePhone } from '../../utils/validators.js'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

const BUDGETS = [200000, 300000, 500000, 1000000]
const FIELD_ORDER = ['items', 'budget', 'fulfillment', 'address', 'receiverPhone', 'deliveryDate', 'deliverySlot', 'customerName', 'phone']

// Khung giờ hôm nay còn kịp không (giờ trên máy khách, cùng quy tắc với API).
function slotOpen(dateIso, slot, prepMinutes) {
  const today = todayIso()
  if (dateIso !== today) return dateIso > today
  const [hours, minutes] = slot.slice(0, 5).split(':').map(Number)
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes() + prepMinutes <= hours * 60 + minutes
}

// Gửi đơn: món đã chọn (hoặc nhờ shop làm theo ý), cách nhận, ngày giờ, người đặt, lời nhắn thiệp.
export default function Checkout() {
  usePageTitle('Đặt hoa')
  const { menu, loading, error, reload } = useMenu()
  const cart = useCart()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { lines, unavailable, total } = cartLines(cart.quantities, menu)

  const [customOpen, setCustomOpen] = useState(() => searchParams.get('theo-y') === '1' || Object.keys(cart.quantities).length === 0)
  const [form, setForm] = useState(() => {
    const saved = readJson(STORAGE_KEYS.customer, {})
    return {
      customerName: saved.name ?? '',
      phone: saved.phone ?? '',
      fulfillment: 'Pickup',
      address: saved.address ?? '',
      forSomeoneElse: false,
      receiverName: '',
      receiverPhone: '',
      dateMode: null, // null = tự chọn hôm nay nếu còn khung giờ, không thì ngày mai
      dateText: '',
      deliverySlot: '',
      occasion: '',
      budget: '',
      colorPreference: '',
      cardMessage: '',
      note: '',
      remember: true,
    }
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const shop = menu?.shop
  const set = (name) => (value) => setForm((current) => ({ ...current, [name]: value }))
  const onInput = (event) => set(event.target.name)(event.target.type === 'checkbox' ? event.target.checked : event.target.value)

  if (!menu) {
    return (
      <div className="shop-page">
        <ShopHeader shop={shop} compact />
        <main className="checkout">
          <ApiState loading={loading} error={error} onRetry={reload} />
        </main>
      </div>
    )
  }

  const today = todayIso()
  const tomorrow = addDaysIso(today, 1)
  const maxDate = addDaysIso(today, shop.maxDaysAhead)
  const todayHasSlots = shop.deliverySlots.some((slot) => slotOpen(today, slot, shop.prepMinutes))
  const dateMode = form.dateMode ?? (todayHasSlots ? 'today' : 'tomorrow')
  const dateIso = dateMode === 'today' ? today : dateMode === 'tomorrow' ? tomorrow : isoFromVn(form.dateText)
  const delivery = form.fulfillment === 'Delivery'

  function chooseDate(mode) {
    setForm((current) => {
      const nextIso = mode === 'today' ? today : mode === 'tomorrow' ? tomorrow : isoFromVn(current.dateText)
      const keepSlot = current.deliverySlot && nextIso && slotOpen(nextIso, current.deliverySlot, shop.prepMinutes)
      return { ...current, dateMode: mode, deliverySlot: keepSlot ? current.deliverySlot : '' }
    })
  }

  function validate() {
    const budget = form.budget ? Number(form.budget) : null
    return compactErrors({
      items: lines.length === 0 && !budget ? 'Chọn ít nhất một món trong bảng giá, hoặc ghi ngân sách để shop làm theo ý.' : '',
      budget: budget !== null && budget < 10000 ? 'Ngân sách tối thiểu 10.000đ.' : '',
      address: delivery && !form.address.trim() ? 'Vui lòng nhập địa chỉ giao hoa.' : '',
      receiverPhone: delivery && form.forSomeoneElse && form.receiverPhone.trim() ? validatePhone(form.receiverPhone) : '',
      deliveryDate: !dateIso
        ? 'Nhập ngày nhận hoa dạng dd/mm/yyyy.'
        : dateIso < today
          ? 'Ngày này đã qua.'
          : dateIso > maxDate
            ? `Chỉ nhận đặt trước tối đa ${shop.maxDaysAhead} ngày.`
            : '',
      deliverySlot: !form.deliverySlot
        ? 'Vui lòng chọn khung giờ.'
        : dateIso && !slotOpen(dateIso, form.deliverySlot, shop.prepMinutes)
          ? 'Khung giờ này đã qua hoặc quá gấp.'
          : '',
      customerName: form.customerName.trim() ? '' : 'Vui lòng nhập tên của bạn.',
      phone: validatePhone(form.phone),
    })
  }

  async function submit(event) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    setSubmitError('')
    if (Object.keys(found).length > 0) {
      if (found.budget || found.items) setCustomOpen(true)
      focusFirstInvalid(found, FIELD_ORDER)
      return
    }

    const body = {
      customerName: form.customerName.trim(),
      phone: normalizePhone(form.phone),
      fulfillment: form.fulfillment,
      address: delivery ? form.address.trim() : null,
      receiverName: delivery && form.forSomeoneElse ? form.receiverName.trim() || null : null,
      receiverPhone: delivery && form.forSomeoneElse ? normalizePhone(form.receiverPhone) : null,
      deliveryDate: dateIso,
      deliverySlot: form.deliverySlot,
      occasion: form.occasion || null,
      budget: form.budget ? Number(form.budget) : null,
      colorPreference: form.colorPreference.trim() || null,
      cardMessage: form.cardMessage.trim() || null,
      note: form.note.trim() || null,
      items: lines.map((line) => ({ optionId: line.option.id, quantity: line.quantity })),
    }

    setSubmitting(true)
    try {
      const placed = await createOrder(body)
      writeJson(STORAGE_KEYS.customer, form.remember ? { name: body.customerName, phone: body.phone, address: form.address.trim() } : null)
      writeJson(
        STORAGE_KEYS.lastOrder,
        { ...body, ...placed, shop: { name: shop.name, phone: shop.phone, zaloPhone: shop.zaloPhone } },
        sessionStorage,
      )
      cart.clear()
      navigate('/dat-hoa/xong', { replace: true })
    } catch (failure) {
      const fieldErrors = getFieldErrors(failure)
      setErrors(fieldErrors)
      setSubmitError(getErrorMessage(failure))
      setSubmitting(false)
      if (failure.response?.status === 400) reload() // có thể vừa đổi giá / hết hàng
    }
  }

  return (
    <div className="shop-page">
      <ShopHeader shop={shop} compact />

      <form className="checkout" onSubmit={submit} noValidate>
        <Link to="/" className="checkout__back">
          <Icon name="back" size={18} /> Chọn thêm hoa
        </Link>
        <h1>Đặt hoa</h1>

        {!shop.acceptingOrders && (
          <div className="notice notice--warn" role="status">
            <Icon name="clock" size={20} />
            <p>Shop đang tạm ngưng nhận đơn online{shop.phone ? <>. Gọi <a href={`tel:${shop.phone}`}>{shop.phone}</a> để đặt</> : ''}.</p>
          </div>
        )}

        {/* 1. Hoa đã chọn */}
        <section className="panel step" aria-labelledby="buoc-1">
          <h2 className="step__title" id="buoc-1">
            <span className="step__number">1</span> Hoa đã chọn
          </h2>
          {lines.length > 0 ? (
            <>
              <ul className="cart-lines">
                {lines.map(({ option, product, quantity, lineTotal }) => (
                  <li key={option.id}>
                    <div className="cart-lines__art">
                      <ProductImage product={product} />
                    </div>
                    <span className="cart-lines__name">
                      {product.name}
                      <small>
                        {option.name} · {formatPrice(option.price)}
                      </small>
                    </span>
                    <span className="cart-lines__total">{formatPrice(lineTotal)}</span>
                    <QuantityStepper value={quantity} label={`${product.name} (${option.name})`} onChange={(value) => cart.setQuantity(option.id, value)} />
                  </li>
                ))}
              </ul>
              <p className="cart-sum">
                Tạm tính <strong>{formatPrice(total)}</strong>
              </p>
            </>
          ) : (
            <p className="muted" id="items" tabIndex={-1}>
              Bạn chưa chọn món nào. Vẫn đặt được: ghi ngân sách ở mục dưới để shop làm theo ý, hoặc{' '}
              <Link to="/">xem bảng giá</Link>.
            </p>
          )}
          {unavailable.length > 0 && (
            <div className="notice notice--warn" role="status">
              <Icon name="flower" size={20} />
              <p>
                {unavailable.length} món đã tạm hết hoặc shop vừa gỡ nên không tính vào đơn.{' '}
                <button type="button" className="link-button" onClick={() => unavailable.forEach((item) => cart.setQuantity(item.optionId, 0))}>
                  Bỏ khỏi giỏ
                </button>
              </p>
            </div>
          )}
          {errors.items && lines.length > 0 && <p className="field__error" role="alert">{errors.items}</p>}
        </section>

        {/* 2. Làm theo ý */}
        <section className="panel step" aria-labelledby="buoc-2">
          <h2 className="step__title" id="buoc-2">
            <span className="step__number">2</span> Nhờ shop làm theo ý
          </h2>
          {!customOpen ? (
            <p className="step__hint">
              Muốn shop phối thêm hoặc làm bó theo ngân sách?{' '}
              <button type="button" className="link-button" onClick={() => setCustomOpen(true)}>
                Ghi yêu cầu
              </button>
            </p>
          ) : (
            <>
              <p className="step__hint">Không bắt buộc nếu bạn đã chọn món ở trên.</p>
              {errors.items && lines.length === 0 && <p className="field__error" role="alert">{errors.items}</p>}
              <div className="field">
                <span id="occasion-label" className="field-label">Dịp tặng</span>
                <div className="chips" role="group" aria-labelledby="occasion-label">
                  {shop.occasions.map((occasion) => (
                    <button key={occasion} type="button" className="chip chip--small" aria-pressed={form.occasion === occasion} onClick={() => set('occasion')(form.occasion === occasion ? '' : occasion)}>
                      {occasion}
                    </button>
                  ))}
                </div>
              </div>
              <Field id="budget" label="Ngân sách khoảng" error={errors.budget}>
                <MoneyInput id="budget" value={form.budget} onChange={set('budget')} />
              </Field>
              <div className="chips budget-chips" role="group" aria-label="Chọn nhanh ngân sách">
                {BUDGETS.map((value) => (
                  <button key={value} type="button" className="chip chip--small" aria-pressed={form.budget === String(value)} onClick={() => set('budget')(String(value))}>
                    {formatPrice(value)}
                  </button>
                ))}
              </div>
              <Field id="colorPreference" label="Màu hoặc loại hoa thích (không bắt buộc)">
                <input id="colorPreference" name="colorPreference" maxLength={80} value={form.colorPreference} onChange={onInput} />
              </Field>
            </>
          )}
        </section>

        {/* 3. Nhận hoa */}
        <section className="panel step" aria-labelledby="buoc-3">
          <h2 className="step__title" id="buoc-3">
            <span className="step__number">3</span> Nhận hoa
          </h2>
          <div className="segmented" role="radiogroup" aria-label="Cách nhận hoa" id="fulfillment">
            <label className="segmented__option">
              <input type="radio" name="fulfillment" value="Pickup" checked={!delivery} onChange={onInput} />
              <strong>
                <Icon name="store" size={20} /> Lấy tại shop
              </strong>
              {shop.address && <small>{shop.address}</small>}
            </label>
            {shop.deliveryEnabled && (
              <label className="segmented__option">
                <input type="radio" name="fulfillment" value="Delivery" checked={delivery} onChange={onInput} />
                <strong>
                  <Icon name="truck" size={20} /> Giao tận nơi
                </strong>
                {shop.deliveryNote && <small>{shop.deliveryNote}</small>}
              </label>
            )}
          </div>
          {errors.fulfillment && <p className="field__error" role="alert">{errors.fulfillment}</p>}

          {delivery && (
            <>
              <Field id="address" label="Địa chỉ giao" error={errors.address}>
                <textarea id="address" name="address" rows={2} maxLength={250} autoComplete="street-address" value={form.address} onChange={onInput} />
              </Field>
              <label className="check">
                <input type="checkbox" name="forSomeoneElse" checked={form.forSomeoneElse} onChange={onInput} />
                Tặng người khác (shop giao tới người nhận)
              </label>
              {form.forSomeoneElse && (
                <div className="form__row">
                  <Field id="receiverName" label="Tên người nhận">
                    <input id="receiverName" name="receiverName" maxLength={100} value={form.receiverName} onChange={onInput} />
                  </Field>
                  <Field id="receiverPhone" label="SĐT người nhận" error={errors.receiverPhone}>
                    <input id="receiverPhone" name="receiverPhone" type="tel" inputMode="tel" maxLength={20} value={form.receiverPhone} onChange={onInput} />
                  </Field>
                </div>
              )}
            </>
          )}

          <div className={`field ${errors.deliveryDate ? 'field--invalid' : ''}`}>
            <span id="date-label" className="field-label">Ngày nhận</span>
            <div className="date-choice" role="group" aria-labelledby="date-label">
              {todayHasSlots && (
                <button type="button" className="chip" aria-pressed={dateMode === 'today'} onClick={() => chooseDate('today')}>
                  Hôm nay
                </button>
              )}
              <button type="button" className="chip" aria-pressed={dateMode === 'tomorrow'} onClick={() => chooseDate('tomorrow')}>
                Ngày mai
              </button>
              <button type="button" className="chip" aria-pressed={dateMode === 'other'} onClick={() => chooseDate('other')}>
                Ngày khác
              </button>
              {dateMode === 'other' && (
                <DateField
                  id="deliveryDate"
                  aria-label="Ngày nhận (dd/mm/yyyy)"
                  value={form.dateText}
                  onChange={(text) => setForm((current) => ({ ...current, dateText: text, deliverySlot: '' }))}
                  min={today}
                  max={maxDate}
                  aria-invalid={errors.deliveryDate ? 'true' : undefined}
                />
              )}
            </div>
            {dateIso && !errors.deliveryDate && (
              <span className="field__hint">
                {friendlyDate(dateIso)}, {formatDate(dateIso)}
              </span>
            )}
            {errors.deliveryDate && <span className="field__error" role="alert">{errors.deliveryDate}</span>}
          </div>

          <div className={`field ${errors.deliverySlot ? 'field--invalid' : ''}`}>
            <span id="slot-label" className="field-label">Khung giờ {delivery ? 'giao' : 'lấy hoa'}</span>
            <div className="slot-grid" role="group" aria-labelledby="slot-label" id="deliverySlot" tabIndex={-1}>
              {shop.deliverySlots.map((slot) => {
                const open = dateIso ? slotOpen(dateIso, slot, shop.prepMinutes) : true
                return (
                  <button key={slot} type="button" className="chip" disabled={!open} aria-pressed={form.deliverySlot === slot} onClick={() => set('deliverySlot')(slot)}>
                    {slot}
                  </button>
                )
              })}
            </div>
            {errors.deliverySlot && <span className="field__error" role="alert">{errors.deliverySlot}</span>}
          </div>
        </section>

        {/* 4. Người đặt */}
        <section className="panel step" aria-labelledby="buoc-4">
          <h2 className="step__title" id="buoc-4">
            <span className="step__number">4</span> Thông tin của bạn
          </h2>
          <div className="form__row">
            <Field id="customerName" label="Tên" error={errors.customerName}>
              <input id="customerName" name="customerName" maxLength={100} autoComplete="name" value={form.customerName} onChange={onInput} />
            </Field>
            <Field id="phone" label="Số điện thoại" error={errors.phone} hint="Shop gọi hoặc nhắn Zalo số này để xác nhận.">
              <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" value={form.phone} onChange={onInput} />
            </Field>
          </div>
          <Field id="cardMessage" label="Lời nhắn ghi thiệp (không bắt buộc)">
            <textarea id="cardMessage" name="cardMessage" rows={2} maxLength={300} value={form.cardMessage} onChange={onInput} />
          </Field>
          <Field id="note" label="Dặn thêm shop (không bắt buộc)">
            <textarea id="note" name="note" rows={2} maxLength={500} value={form.note} onChange={onInput} />
          </Field>
          <label className="check">
            <input type="checkbox" name="remember" checked={form.remember} onChange={onInput} />
            Nhớ tên, số điện thoại trên máy này cho lần sau
          </label>
        </section>

        <div className="submit-bar">
          {submitError && (
            <p className="field__error" role="alert">
              {submitError}
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting || !shop.acceptingOrders}>
            {submitting ? 'Đang gửi...' : `Gửi đơn cho shop${total > 0 ? ` · ${formatPrice(total)}` : ''}`}
          </button>
          <p className="submit-bar__note">Chưa cần trả tiền. Shop sẽ gọi hoặc nhắn Zalo để xác nhận.</p>
        </div>
      </form>
    </div>
  )
}
