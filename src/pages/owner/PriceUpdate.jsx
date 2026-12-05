import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { createImport } from '../../api/imports.js'
import { getProducts, setProductStatus } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import DateField from '../../components/DateField.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { addDaysIso, formatDate, formatPrice, groupDigits, isoFromVn, marginPercent, todayIso, toDigits } from '../../utils/format.js'

const MARKUPS = [1.5, 1.8, 2, 2.5]
const roundUp = (value) => Math.ceil(value / 1000) * 1000
const todayVn = () => formatDate(todayIso())

// Hoa về / giá chợ đổi: gõ giá mới cho những dòng cần đổi, để trống là giữ giá cũ. Lưu một lần là bảng giá của khách đổi ngay.
export default function PriceUpdate() {
  const { newCount } = useOutletContext()
  usePageTitle('Đổi giá', newCount > 0 ? `(${newCount})` : '')
  const { data, loading, error, reload } = useApi(getProducts)

  const [rows, setRows] = useState({}) // { optionId: { cost, sale, quantity, saleTouched } } — chuỗi chữ số, '' = giữ nguyên
  const [info, setInfo] = useState({ dateText: todayVn(), supplier: '', note: '' })
  const [markup, setMarkup] = useState(null)
  const [withQuantity, setWithQuantity] = useState(false)
  const [query, setQuery] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)
  const [restocked, setRestocked] = useState({})

  const products = data ?? []
  const keyword = query.trim().toLowerCase()
  const visible = products.filter((product) => `${product.name} ${product.flowers}`.toLowerCase().includes(keyword))

  function rowOf(optionId) {
    return rows[optionId] ?? { cost: '', sale: '', quantity: '', saleTouched: false }
  }

  function setCost(option, cost) {
    setRows((current) => {
      const row = current[option.id] ?? { cost: '', sale: '', quantity: '', saleTouched: false }
      const next = { ...row, cost }
      // Đang chọn "giá bán = giá nhập × n" và chưa tự sửa giá bán dòng này: tự tính giá bán.
      if (markup && !row.saleTouched) next.sale = cost ? String(roundUp(Number(cost) * markup)) : ''
      return { ...current, [option.id]: next }
    })
  }

  function setField(option, name, value) {
    setRows((current) => {
      const row = current[option.id] ?? { cost: '', sale: '', quantity: '', saleTouched: false }
      return { ...current, [option.id]: { ...row, [name]: value, ...(name === 'sale' ? { saleTouched: value !== '' } : {}) } }
    })
  }

  // Các dòng thật sự đổi (so với giá đang dùng).
  const lines = []
  for (const product of products) {
    for (const option of product.options) {
      const row = rows[option.id]
      if (!row) continue
      const costPrice = row.cost !== '' ? Number(row.cost) : option.costPrice
      const salePrice = row.sale !== '' ? Number(row.sale) : option.price
      const quantity = withQuantity && row.quantity ? Number(row.quantity) : 0
      if (costPrice !== option.costPrice || salePrice !== option.price || quantity > 0) {
        lines.push({ option, product, optionId: option.id, quantity, costPrice, salePrice })
      }
    }
  }

  const changedIds = new Set(lines.map((line) => line.optionId))

  async function submit(event) {
    event.preventDefault()
    const importDate = isoFromVn(info.dateText)
    const today = todayIso()
    const found = {}
    if (!importDate) found.importDate = 'Nhập ngày dạng dd/mm/yyyy.'
    else if (importDate > today) found.importDate = 'Ngày không được ở tương lai.'
    else if (importDate < addDaysIso(today, -365)) found.importDate = 'Chỉ ghi lùi tối đa một năm.'
    for (const line of lines) {
      if (line.salePrice < 500) found[`sale-${line.optionId}`] = 'Giá bán tối thiểu 500đ.'
      if (line.quantity > 0 && line.costPrice == null) found[`cost-${line.optionId}`] = 'Có số lượng thì cần giá nhập.'
    }
    setErrors(found)
    setSubmitError('')
    setSaved(null)
    if (Object.keys(found).length > 0) {
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }
    if (lines.length === 0) {
      setSubmitError('Chưa có giá nào thay đổi.')
      return
    }

    setSaving(true)
    try {
      const receipt = await createImport({
        importDate,
        supplier: info.supplier.trim() || null,
        note: info.note.trim() || null,
        lines: lines.map(({ optionId, quantity, costPrice, salePrice }) => ({ optionId, quantity, costPrice, salePrice })),
      })
      setSaved(receipt)
      setRows({})
      setInfo((current) => ({ ...current, note: '' }))
      reload()
      window.scrollTo(0, 0) // thông báo "đã lưu" nằm đầu trang
    } catch (failure) {
      setSubmitError(getErrorMessage(failure))
    } finally {
      setSaving(false)
    }
  }

  async function restock(product) {
    setRestocked((current) => ({ ...current, [product.id]: true }))
    try {
      await setProductStatus(product.id, { isSoldOut: false, isHidden: product.isHidden })
    } catch (failure) {
      setRestocked((current) => ({ ...current, [product.id]: false }))
      setSubmitError(getErrorMessage(failure))
    }
  }

  return (
    <form className="price-update" onSubmit={submit} noValidate>
      <div className="page-head">
        <div>
          <h1>Hoa về, đổi giá</h1>
          <p className="page-head__sub">Gõ giá mới cho dòng cần đổi, dòng nào để trống là giữ giá cũ. Bấm Lưu là bảng giá của khách đổi ngay.</p>
        </div>
        <Link to="/quan-ly/lich-su" className="btn btn--light btn--sm">
          <Icon name="history" size={18} /> Lịch sử đổi giá
        </Link>
      </div>

      {saved && (
        <div className="notice notice--ok" role="status">
          <Icon name="check" size={20} />
          <p>
            Đã lưu {saved.lines.length} giá ({saved.code}). Bảng giá của khách đã đổi. Lỡ tay?{' '}
            <Link to="/quan-ly/lich-su">Hoàn tác trong Lịch sử</Link>
          </p>
        </div>
      )}

      <section className="panel price-update__info">
        <div className="form__row">
          <div className={`field ${errors.importDate ? 'field--invalid' : ''}`}>
            <label htmlFor="importDate">Ngày hoa về</label>
            <DateField id="importDate" value={info.dateText} max={todayIso()} onChange={(dateText) => setInfo((current) => ({ ...current, dateText }))} />
            {errors.importDate && <span className="field__error">{errors.importDate}</span>}
          </div>
          <Field id="supplier" label="Lấy hoa ở đâu (không bắt buộc)">
            <input id="supplier" maxLength={120} placeholder="vd: chợ hoa Đà Lạt" value={info.supplier} onChange={(event) => setInfo((current) => ({ ...current, supplier: event.target.value }))} />
          </Field>
        </div>

        <div className="field">
          <span className="field-label" id="markup-label">
            Tự tính giá bán khi gõ giá nhập
          </span>
          <div className="chips" role="group" aria-labelledby="markup-label">
            <button type="button" className="chip chip--small" aria-pressed={markup === null} onClick={() => setMarkup(null)}>
              Tự gõ
            </button>
            {MARKUPS.map((value) => (
              <button key={value} type="button" className="chip chip--small" aria-pressed={markup === value} onClick={() => setMarkup(value)}>
                × {String(value).replace('.', ',')}
              </button>
            ))}
          </div>
          <span className="field__hint">Ví dụ chọn × 2: nhập 7.000đ thì giá bán tự thành 14.000đ (làm tròn lên nghìn), vẫn sửa tay được.</span>
        </div>

        <BundleCalculator />

        <label className="check">
          <input type="checkbox" checked={withQuantity} onChange={(event) => setWithQuantity(event.target.checked)} />
          Ghi cả số lượng nhập (để xem tổng tiền nhập trong lịch sử)
        </label>
      </section>

      <div className="menu-search">
        <Icon name="search" size={20} />
        <input type="search" aria-label="Tìm hoa" placeholder="Tìm hoa vừa về..." value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {data && products.length === 0 && (
        <div className="empty">
          <p>Chưa có hoa nào để đổi giá.</p>
          <Link to="/quan-ly/hoa/moi" className="btn btn--primary">
            <Icon name="plus" size={18} /> Thêm hoa
          </Link>
        </div>
      )}

      <ul className="price-products">
        {visible.map((product) => (
          <li key={product.id} className="panel price-product">
            <div className="price-product__head">
              <span className="price-product__art">
                <ProductImage product={product} />
              </span>
              <h2>{product.name}</h2>
              {product.isHidden && <span className="badge">Đang ẩn</span>}
              {product.isSoldOut && !restocked[product.id] && (
                <button type="button" className="chip chip--small price-product__restock" onClick={() => restock(product)}>
                  Tạm hết · bấm khi có hàng lại
                </button>
              )}
              {restocked[product.id] && <span className="badge badge--ok">Đã có hàng lại</span>}
            </div>
            <ul className="price-rows">
              {product.options.map((option) => {
                const row = rowOf(option.id)
                const cost = row.cost !== '' ? Number(row.cost) : option.costPrice
                const sale = row.sale !== '' ? Number(row.sale) : option.price
                const changed = changedIds.has(option.id)
                const margin = marginPercent(sale, cost)
                return (
                  <li key={option.id} className={`price-row ${changed ? 'price-row--changed' : ''} ${withQuantity ? 'price-row--qty' : ''}`}>
                    <span className="price-row__name">{option.name}</span>
                    <PriceInput
                      id={`cost-${option.id}`}
                      label="Giá nhập"
                      current={option.costPrice}
                      value={row.cost}
                      error={errors[`cost-${option.id}`]}
                      onChange={(value) => setCost(option, value)}
                    />
                    <PriceInput
                      id={`sale-${option.id}`}
                      label="Giá bán"
                      current={option.price}
                      value={row.sale}
                      error={errors[`sale-${option.id}`]}
                      onChange={(value) => setField(option, 'sale', value)}
                    />
                    {withQuantity && (
                      <div className="price-input">
                        <label htmlFor={`qty-${option.id}`}>Số {option.unit}</label>
                        <input
                          id={`qty-${option.id}`}
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={row.quantity}
                          onChange={(event) => setField(option, 'quantity', toDigits(event.target.value).slice(0, 6))}
                        />
                      </div>
                    )}
                    {margin !== null && (
                      <span className={`price-row__margin ${margin < 20 ? 'price-row__margin--low' : ''}`}>lãi {margin}%</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ul>

      <div className="save-bar">
        <div className="save-bar__inner">
          <p className="save-bar__summary">
            {lines.length > 0 ? (
              <>
                <strong>{lines.length}</strong> giá sẽ đổi
              </>
            ) : (
              'Chưa đổi giá nào'
            )}
          </p>
          {submitError && (
            <p className="field__error" role="alert">
              {submitError}
            </p>
          )}
          {lines.length > 0 && (
            <button type="button" className="link-button" onClick={() => setRows({})}>
              Xóa hết chữ đã gõ
            </button>
          )}
          <button type="submit" className="btn btn--primary" disabled={saving || lines.length === 0}>
            {saving ? 'Đang lưu...' : 'Lưu giá mới'}
          </button>
        </div>
      </div>
    </form>
  )
}

function PriceInput({ id, label, current, value, error, onChange }) {
  return (
    <div className={`price-input ${error ? 'field--invalid' : ''}`}>
      <label htmlFor={id}>
        {label} <small>{current != null ? `đang ${groupDigits(String(current))}` : 'chưa có'}</small>
      </label>
      <MoneyInput id={id} value={value} onChange={onChange} placeholder={current != null ? groupDigits(String(current)) : ''} aria-invalid={error ? 'true' : undefined} />
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}

// Mua cả bó ở chợ (vd 300.000đ bó 50 cành) → giá nhập 1 cành.
function BundleCalculator() {
  const [price, setPrice] = useState('')
  const [count, setCount] = useState('')
  const each = price && Number(count) > 0 ? Math.round(Number(price) / Number(count)) : null
  return (
    <details className="calc">
      <summary>Mua cả bó? Tính giá nhập 1 cành</summary>
      <div className="calc__body">
        <div className="price-input">
          <label htmlFor="calc-price">Giá cả bó</label>
          <MoneyInput id="calc-price" value={price} onChange={setPrice} />
        </div>
        <span className="calc__op" aria-hidden="true">
          ÷
        </span>
        <div className="price-input">
          <label htmlFor="calc-count">Số cành</label>
          <input id="calc-count" type="text" inputMode="numeric" autoComplete="off" value={count} onChange={(event) => setCount(toDigits(event.target.value).slice(0, 4))} />
        </div>
        <p className="calc__result" aria-live="polite">
          {each !== null ? (
            <>
              = <strong>{formatPrice(each)}</strong> / cành
            </>
          ) : (
            'Gõ giá bó và số cành'
          )}
        </p>
      </div>
    </details>
  )
}
