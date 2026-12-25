import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage, getFieldErrors } from '../../api/client.js'
import { createOrder } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import DateField from '../../components/DateField.jsx'
import Field from '../../components/Field.jsx'
import Emoji from '../../components/Emoji.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import QuantityStepper from '../../components/QuantityStepper.jsx'
import useCart from '../../hooks/useCart.js'
import useAuth from '../../hooks/useAuth.js'
import useMenu from '../../hooks/useMenu.js'
import useNow from '../../hooks/useNow.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { focusFirstInvalid } from '../../utils/focus.js'
import { addDaysIso, formatDate, formatPrice, friendlyDate, isoFromVn, todayIso } from '../../utils/format.js'
import { rememberOrder } from '../../utils/myOrders.js'
import { occasionEmoji } from '../../utils/occasions.js'
import { ASAP, HOURS, MINUTES, quickTimes, timePassed, timeText } from '../../utils/pickupTime.js'
import { BANNER_MAX, BANNER_SAMPLES, bannerLikely, CARD_SAMPLES } from '../../utils/samples.js'
import { readJson, STORAGE_KEYS, writeJson } from '../../utils/storage.js'
import { compactErrors, normalizePhone, validatePhone } from '../../utils/validators.js'
import SampleLines from './SampleLines.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

const BUDGETS = [200000, 300000, 500000, 1000000]
const FIELD_ORDER = ['items', 'budget', 'fulfillment', 'address', 'receiverPhone', 'deliveryDate', 'deliverySlot', 'customerName', 'phone']

// Gửi đơn: món đã chọn (hoặc nhờ shop làm theo ý), cách nhận, giờ nhận, lời ghi thiệp và chữ băng rôn (có câu mẫu), người đặt.
// Khách đang ở shop thì chỉ cần bấm gửi, trang sau hiện cách trả tiền.
export default function Checkout() {
  usePageTitle('Đặt hoa')
  const { menu, loading, error, reload } = useMenu()
  const cart = useCart()
  const navigate = useNavigate()
  const { isOwner } = useAuth()
  const now = useNow()
  const [searchParams] = useSearchParams()
  const { lines, unavailable, total } = cartLines(cart.quantities, menu)

  const [customOpen, setCustomOpen] = useState(() => searchParams.get('theo-y') === '1' || Object.keys(cart.quantities).length === 0)
  const [form, setForm] = useState(() => {
    const saved = readJson(STORAGE_KEYS.customer, {})
    return {
      customerName: saved.name ?? '',
      phone: saved.phone ?? '',
      fulfillment: isOwner ? 'AtShop' : 'Pickup', // máy chủ shop thường là đang đặt hộ khách tại quầy
      address: saved.address ?? '',
      forSomeoneElse: false,
      receiverName: '',
      receiverPhone: '',
      timeMode: 'asap', // 'asap' = càng sớm càng tốt (hôm nay), 'later' = hẹn ngày giờ
      dateMode: 'today',
      dateText: '',
      time: '', // "HH:mm"
      occasion: '',
      budget: '',
      colorPreference: '',
      cardMessage: '',
      bannerText: '',
      note: '',
      remember: !isOwner,
    }
  })
  // null = tự đoán theo giỏ hoa (có kệ, lẵng, hoa viếng thì mở sẵn); khách bấm thêm / bỏ thì theo khách.
  const [bannerOpen, setBannerOpen] = useState(null)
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
  const atShop = form.fulfillment === 'AtShop'
  const delivery = form.fulfillment === 'Delivery'
  const asap = form.timeMode === 'asap'
  const dateIso = asap || form.dateMode === 'today' ? today : form.dateMode === 'tomorrow' ? tomorrow : isoFromVn(form.dateText)
  const [hour, minute] = form.time ? form.time.split(':') : ['', '']
  // Dịp đoán được từ lựa chọn của khách, để đưa câu mẫu hợp dịp lên đầu.
  const likelyOccasions = [...new Set([form.occasion, ...lines.flatMap((line) => line.product.occasions ?? [])].filter(Boolean))]
  const bannerShown = bannerOpen ?? (Boolean(form.bannerText) || bannerLikely(lines, form.occasion))

  function validate() {
    const budget = form.budget ? Number(form.budget) : null
    return compactErrors({
      items: lines.length === 0 && !budget ? 'Chọn ít nhất một món trong bảng giá, hoặc ghi ngân sách để shop làm theo ý.' : '',
      budget: budget !== null && budget < 10000 ? 'Ngân sách tối thiểu 10.000đ.' : '',
      address: delivery && !form.address.trim() ? 'Vui lòng nhập địa chỉ giao hoa.' : '',
      receiverPhone: delivery && form.forSomeoneElse && form.receiverPhone.trim() ? validatePhone(form.receiverPhone) : '',
      deliveryDate:
        atShop || asap
          ? ''
          : !dateIso
            ? 'Nhập ngày nhận hoa dạng dd/mm/yyyy.'
            : dateIso < today
              ? 'Ngày này đã qua.'
              : dateIso > maxDate
                ? `Chỉ nhận đặt trước tối đa ${shop.maxDaysAhead} ngày.`
                : '',
      deliverySlot:
        atShop || asap
          ? ''
          : !form.time
            ? 'Vui lòng chọn giờ nhận.'
            : dateIso === today && timePassed(form.time, now)
              ? 'Giờ này đã qua, hãy chọn giờ khác.'
              : '',
      customerName: atShop || form.customerName.trim() ? '' : 'Vui lòng nhập tên của bạn.',
      phone: atShop && !form.phone.trim() ? '' : validatePhone(form.phone),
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
      customerName: form.customerName.trim() || null,
      phone: normalizePhone(form.phone),
      fulfillment: form.fulfillment,
      address: delivery ? form.address.trim() : null,
      receiverName: delivery && form.forSomeoneElse ? form.receiverName.trim() || null : null,
      receiverPhone: delivery && form.forSomeoneElse ? normalizePhone(form.receiverPhone) : null,
      deliveryDate: atShop ? undefined : dateIso, // mua tại quầy thì server tự ghi hôm nay
      deliverySlot: atShop ? undefined : asap ? ASAP : form.time,
      occasion: form.occasion || null,
      budget: form.budget ? Number(form.budget) : null,
      colorPreference: form.colorPreference.trim() || null,
      cardMessage: form.cardMessage.trim() || null,
      bannerText: bannerShown ? form.bannerText.trim() || null : null,
      note: form.note.trim() || null,
      items: lines.map((line) => ({ optionId: line.option.id, quantity: line.quantity })),
    }

    setSubmitting(true)
    try {
      const placed = await createOrder(body)
      if (!form.remember) writeJson(STORAGE_KEYS.customer, null)
      else if (body.phone) writeJson(STORAGE_KEYS.customer, { name: body.customerName, phone: body.phone, address: form.address.trim() })
      // Máy của khách (không phải máy shop đặt hộ) thì nhớ đơn để lần sau mở web có lối vào trang theo dõi.
      if (form.remember && !isOwner && !atShop) rememberOrder(placed)
      writeJson(
        STORAGE_KEYS.lastOrder,
        {
          ...body,
          ...placed,
          shop: { name: shop.name, logoUrl: shop.logoUrl, phone: shop.phone, zaloPhone: shop.zaloPhone, messengerUrl: shop.messengerUrl, mapUrl: shop.mapUrl, paymentQrUrl: shop.paymentQrUrl, paymentInfo: shop.paymentInfo, bankBin: shop.bankBin, bankAccount: shop.bankAccount },
        },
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
                      <Emoji name={occasionEmoji(occasion)} size={18} /> {occasion}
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
              <input type="radio" name="fulfillment" value="AtShop" checked={atShop} onChange={onInput} />
              <strong>
                <Emoji name="round-pushpin" size={22} /> Tôi đang ở shop
              </strong>
              <small>Lấy ngay, trả tiền luôn</small>
            </label>
            <label className="segmented__option">
              <input type="radio" name="fulfillment" value="Pickup" checked={form.fulfillment === 'Pickup'} onChange={onInput} />
              <strong>
                <Emoji name="shopping-bags" size={22} /> Tới shop lấy
              </strong>
              {shop.address && <small>{shop.address}</small>}
            </label>
            {shop.deliveryEnabled && (
              <label className="segmented__option">
                <input type="radio" name="fulfillment" value="Delivery" checked={delivery} onChange={onInput} />
                <strong>
                  <Emoji name="motor-scooter" size={22} /> Giao tận nơi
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

          {atShop ? (
            <div className="notice notice--warn" role="status">
              <Icon name="clock" size={20} />
              <p>Shop làm hoa cho bạn ngay bây giờ. Bấm nút bên dưới để xem cách trả tiền.</p>
            </div>
          ) : (
            <>
              <div className="field">
                <span id="time-label" className="field-label">Khi nào {delivery ? 'giao' : 'lấy hoa'}?</span>
                <span className="field__hint">
                  Bây giờ là {timeText(now)}, {formatDate(today)}
                </span>
                <div className="chips" role="group" aria-labelledby="time-label">
                  <button type="button" className="chip" aria-pressed={asap} onClick={() => set('timeMode')('asap')}>
                    {ASAP}
                  </button>
                  <button type="button" className="chip" aria-pressed={!asap} onClick={() => set('timeMode')('later')}>
                    Hẹn giờ
                  </button>
                </div>
                {asap && (
                  <span className="field__hint">
                    Shop sẽ gọi báo giờ sớm nhất làm được{shop.openingHours ? ` (mở cửa: ${shop.openingHours})` : ''}.
                  </span>
                )}
              </div>

              {!asap && (
                <>
                  <div className={`field ${errors.deliveryDate ? 'field--invalid' : ''}`}>
                    <span id="date-label" className="field-label">Ngày nhận</span>
                    <div className="date-choice" role="group" aria-labelledby="date-label">
                      {[
                        ['today', 'Hôm nay'],
                        ['tomorrow', 'Ngày mai'],
                        ['other', 'Ngày khác'],
                      ].map(([mode, label]) => (
                        <button key={mode} type="button" className="chip" aria-pressed={form.dateMode === mode} onClick={() => set('dateMode')(mode)}>
                          {label}
                        </button>
                      ))}
                      {form.dateMode === 'other' && (
                        <DateField
                          id="deliveryDate"
                          aria-label="Ngày nhận (dd/mm/yyyy)"
                          value={form.dateText}
                          onChange={set('dateText')}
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
                    <span id="slot-label" className="field-label">Giờ {delivery ? 'giao' : 'lấy'}</span>
                    {dateIso === today && (
                      <div className="chips" role="group" aria-label="Chọn nhanh giờ">
                        {quickTimes(now).map((item) => (
                          <button key={item.label} type="button" className="chip chip--small" aria-pressed={form.time === item.time} onClick={() => set('time')(item.time)}>
                            {item.label} ({item.time})
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="time-pick" role="group" aria-labelledby="slot-label" id="deliverySlot" tabIndex={-1}>
                      <select aria-label="Giờ" value={hour} onChange={(event) => set('time')(event.target.value ? `${event.target.value}:${minute || '00'}` : '')}>
                        <option value="">Giờ</option>
                        {HOURS.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                      <span aria-hidden="true">:</span>
                      <select aria-label="Phút" value={minute} disabled={!hour} onChange={(event) => set('time')(`${hour}:${event.target.value}`)}>
                        {!hour && <option value="">Phút</option>}
                        {MINUTES.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </div>
                    {errors.deliverySlot && <span className="field__error" role="alert">{errors.deliverySlot}</span>}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        {/* 4. Lời ghi thiệp, chữ băng rôn */}
        <section className="panel step" aria-labelledby="buoc-4">
          <h2 className="step__title" id="buoc-4">
            <span className="step__number">4</span> Lời nhắn kèm hoa
          </h2>
          <p className="step__hint">Không bắt buộc. Shop viết và in đúng như bạn ghi.</p>
          <Field id="cardMessage" label="Lời ghi trên thiệp">
            <textarea id="cardMessage" name="cardMessage" rows={2} maxLength={300} value={form.cardMessage} onChange={onInput} />
          </Field>
          <SampleLines id="mau-thiep" label="Câu mẫu, bấm để dùng" samples={CARD_SAMPLES} prefer={likelyOccasions} value={form.cardMessage} onPick={set('cardMessage')} collapsed />

          {bannerShown ? (
            <>
              <Field
                id="bannerText"
                label="Chữ in trên băng rôn"
                hint={`Dùng cho kệ khai trương, hoa viếng. Ghi cả tên người hoặc đơn vị gửi, ví dụ: Chúc mừng khai trương, Công ty Minh Anh kính tặng. Còn ${BANNER_MAX - form.bannerText.length} ký tự.`}
              >
                <textarea id="bannerText" name="bannerText" rows={2} maxLength={BANNER_MAX} value={form.bannerText} onChange={onInput} />
              </Field>
              <SampleLines id="mau-bang-ron" label="Câu mẫu, bấm để dùng rồi ghi thêm tên người gửi" samples={BANNER_SAMPLES} prefer={likelyOccasions} value={form.bannerText} onPick={set('bannerText')} />
              {!form.bannerText && (
                <p className="samples__open">
                  <button type="button" className="link-button" onClick={() => setBannerOpen(false)}>
                    Đơn này không cần băng rôn
                  </button>
                </p>
              )}
            </>
          ) : (
            <p className="samples__open">
              Đặt kệ khai trương hoặc hoa viếng?{' '}
              <button type="button" className="link-button" onClick={() => setBannerOpen(true)}>
                Thêm chữ băng rôn
              </button>
            </p>
          )}
        </section>

        {/* 5. Người đặt */}
        <section className="panel step" aria-labelledby="buoc-5">
          <h2 className="step__title" id="buoc-5">
            <span className="step__number">5</span> Thông tin của bạn
          </h2>
          <div className="form__row">
            <Field id="customerName" label={atShop ? 'Tên (không bắt buộc)' : 'Tên'} error={errors.customerName}>
              <input id="customerName" name="customerName" maxLength={100} autoComplete="name" value={form.customerName} onChange={onInput} />
            </Field>
            <Field id="phone" label={atShop ? 'Số điện thoại (không bắt buộc)' : 'Số điện thoại'} error={errors.phone} hint={atShop ? undefined : 'Shop gọi hoặc nhắn Zalo số này để xác nhận, không dùng vào việc khác.'}>
              <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" value={form.phone} onChange={onInput} />
            </Field>
          </div>
          <Field id="note" label="Dặn thêm shop (không bắt buộc)">
            <textarea id="note" name="note" rows={2} maxLength={500} value={form.note} onChange={onInput} />
          </Field>
          <label className="check">
            <input type="checkbox" name="remember" checked={form.remember} onChange={onInput} />
            Nhớ tên, số điện thoại trên máy này cho lần sau
          </label>
        </section>

        {!isOwner && (
          <p className="checkout__policy">
            Bấm gửi đơn là bạn đồng ý để shop dùng tên, số điện thoại, địa chỉ trên để làm và giao đơn này.{' '}
            <Link to="/chinh-sach">Xem chính sách đặt hoa, đổi hoa và bảo mật</Link>
          </p>
        )}
        <div className="submit-bar">
          {submitError && (
            <p className="field__error" role="alert">
              {submitError}
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting || !shop.acceptingOrders}>
            {submitting ? 'Đang gửi...' : `${atShop ? 'Đặt và trả tiền' : 'Gửi đơn cho shop'}${total > 0 ? ` · ${formatPrice(total)}` : ''}`}
          </button>
          <p className="submit-bar__note">
            {atShop ? 'Bước sau hiện số tiền: chuyển khoản hoặc trả tiền mặt tại quầy.' : 'Chưa cần trả tiền. Shop sẽ gọi hoặc nhắn Zalo để xác nhận.'}
          </p>
        </div>
      </form>
    </div>
  )
}
