import { useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router'
import { getCategories } from '../../api/categories.js'
import { assetUrl, getErrorMessage, getFieldErrors } from '../../api/client.js'
import { createProduct, deleteProduct, getProduct, updateProduct, uploadImage } from '../../api/products.js'
import { getShop } from '../../api/shop.js'
import ApiState from '../../components/ApiState.jsx'
import Field from '../../components/Field.jsx'
import Emoji from '../../components/Emoji.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import Switch from '../../components/Switch.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatPrice, marginPercent } from '../../utils/format.js'
import { BADGES, GIFT_OCCASIONS, occasionEmoji } from '../../utils/occasions.js'
import { resizeImage } from '../../utils/image.js'
import { compactErrors } from '../../utils/validators.js'

// Số ảnh chụp thêm tối đa của một mẫu (ShopRules.MaxExtraImages bên API).
const MAX_EXTRA_IMAGES = 5

// Màu dùng để vẽ hình minh họa khi chưa có ảnh chụp.
const COLORS = [
  { hex: '#d22d3d', name: 'Đỏ' },
  { hex: '#ec7fa6', name: 'Hồng' },
  { hex: '#f6b8cb', name: 'Hồng phấn' },
  { hex: '#f08a3c', name: 'Cam' },
  { hex: '#f2c230', name: 'Vàng' },
  { hex: '#f4efe6', name: 'Trắng' },
  { hex: '#f1d6ae', name: 'Kem' },
  { hex: '#8e5bb5', name: 'Tím' },
  { hex: '#5a8fd6', name: 'Xanh dương' },
  { hex: '#6aa84f', name: 'Xanh lá' },
]
const MAX_OPTIONS = 10

let nextKey = 1
const newOption = (unit) => ({ key: `moi-${nextKey++}`, id: null, unit, label: '', price: '', costPrice: '', originalPrice: '' })

// Thêm / sửa một loại hoa: ảnh, tên, nhóm, các cách bán (cành, bó 10 cành, giỏ...) mỗi cách một giá.
export default function FlowerEditor() {
  const { productId } = useParams()
  const isNew = !productId
  const { data, loading, error, status, reload } = useApi(
    () => Promise.all([getCategories(), getShop(), isNew ? Promise.resolve(null) : getProduct(productId)]),
    [productId],
  )

  if (!data) {
    return (
      <>
        <BackLink />
        <ApiState loading={loading} error={status === 404 ? 'Không tìm thấy loại hoa này, có thể đã bị xóa.' : error} onRetry={reload} />
      </>
    )
  }
  const [categories, shop, product] = data
  return <EditorForm key={productId ?? 'moi'} categories={categories} units={shop.units} product={product} />
}

function BackLink() {
  return (
    <Link to="/quan-ly/hoa" className="back-link">
      <Icon name="back" size={18} /> Hàng và giá
    </Link>
  )
}

function EditorForm({ categories, units, product }) {
  const { newCount } = useOutletContext()
  const isNew = !product
  usePageTitle(isNew ? 'Thêm hoa' : `Sửa ${product.name}`, newCount > 0 ? `(${newCount})` : '')
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const extraInput = useRef(null)

  const [form, setForm] = useState(() =>
    product
      ? {
          name: product.name,
          categoryId: product.categoryId,
          flowers: product.flowers ?? '',
          description: product.description ?? '',
          petalColor: product.petalColor,
          imageUrl: product.imageUrl ?? '',
          extraImages: product.extraImages ?? [],
          badge: product.badge ?? '',
          isSoldOut: product.isSoldOut,
          isHidden: product.isHidden,
          occasions: product.occasions ?? [],
          options: product.options.map((option) => ({
            key: `id-${option.id}`,
            id: option.id,
            unit: option.unit,
            label: option.label ?? '',
            price: String(option.price),
            costPrice: option.costPrice == null ? '' : String(option.costPrice),
            originalPrice: option.originalPrice == null ? '' : String(option.originalPrice),
          })),
        }
      : {
          name: '',
          categoryId: categories[0]?.id ?? 0,
          flowers: '',
          description: '',
          petalColor: COLORS[1].hex,
          imageUrl: '',
          extraImages: [],
          badge: '',
          isSoldOut: false,
          isHidden: false,
          occasions: [],
          options: [newOption('cành'), newOption('bó')],
        },
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [photo, setPhoto] = useState({ busy: false, error: '' })

  const set = (name) => (value) => setForm((current) => ({ ...current, [name]: value }))
  const onInput = (event) => set(event.target.name)(event.target.value)
  const toggleOccasion = (occasion) =>
    setForm((current) => ({
      ...current,
      occasions: current.occasions.includes(occasion) ? current.occasions.filter((item) => item !== occasion) : [...current.occasions, occasion],
    }))
  const setOption = (key, name, value) =>
    setForm((current) => ({ ...current, options: current.options.map((option) => (option.key === key ? { ...option, [name]: value } : option)) }))
  const removeOption = (key) => setForm((current) => ({ ...current, options: current.options.filter((option) => option.key !== key) }))
  const addOption = () =>
    setForm((current) => {
      const used = new Set(current.options.map((option) => option.unit))
      const unit = units.find((item) => !used.has(item)) ?? 'bó'
      return { ...current, options: [...current.options, newOption(unit)] }
    })

  async function pickPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // chọn lại cùng ảnh vẫn chạy
    if (!file) return
    setPhoto({ busy: true, error: '' })
    try {
      const blob = await resizeImage(file)
      const url = await uploadImage(blob)
      set('imageUrl')(url)
      setPhoto({ busy: false, error: '' })
    } catch (failure) {
      setPhoto({ busy: false, error: failure.response || failure.request ? getErrorMessage(failure) : 'Không đọc được ảnh này, thử ảnh khác.' })
    }
  }

  // Ảnh chụp thêm: chọn được nhiều ảnh một lần, tải lần lượt.
  async function pickExtraPhotos(event) {
    const files = [...(event.target.files ?? [])].slice(0, MAX_EXTRA_IMAGES - form.extraImages.length)
    event.target.value = ''
    if (files.length === 0) return
    setPhoto({ busy: true, error: '' })
    try {
      for (const file of files) {
        const url = await uploadImage(await resizeImage(file))
        setForm((current) => ({ ...current, extraImages: [...current.extraImages, url] }))
      }
      setPhoto({ busy: false, error: '' })
    } catch (failure) {
      setPhoto({ busy: false, error: failure.response || failure.request ? getErrorMessage(failure) : 'Không đọc được ảnh này, thử ảnh khác.' })
    }
  }

  // Đưa một ảnh chụp thêm lên làm ảnh chính; ảnh chính cũ xuống hàng ảnh thêm.
  const makeMain = (url) =>
    setForm((current) => ({
      ...current,
      imageUrl: url,
      extraImages: [current.imageUrl, ...current.extraImages.filter((item) => item !== url)].filter(Boolean),
    }))
  const removeExtra = (url) => setForm((current) => ({ ...current, extraImages: current.extraImages.filter((item) => item !== url) }))
  // Bỏ ảnh chính: còn ảnh chụp thêm thì ảnh đầu tiên lên thay, hết ảnh thì dùng hình vẽ.
  const removeMain = () => setForm((current) => ({ ...current, imageUrl: current.extraImages[0] ?? '', extraImages: current.extraImages.slice(1) }))

  function validate() {
    const found = {
      name: form.name.trim() ? '' : 'Vui lòng nhập tên hàng.',
      categoryId: form.categoryId ? '' : 'Vui lòng chọn nhóm.',
      options: form.options.length === 0 ? 'Cần ít nhất một cách bán có giá.' : '',
    }
    const seen = new Set()
    form.options.forEach((option, index) => {
      const name = `${option.unit} ${option.label.trim().toLowerCase()}`
      found[`options[${index}].label`] = seen.has(name) ? 'Trùng với một cách bán ở trên, ghi thêm chi tiết (vd: 10 cành).' : ''
      seen.add(name)
      const price = Number(option.price)
      found[`options[${index}].price`] = !option.price ? 'Nhập giá bán.' : price < 500 ? 'Giá bán tối thiểu 500đ.' : ''
      found[`options[${index}].originalPrice`] = option.originalPrice && Number(option.originalPrice) <= price ? 'Giá cũ phải cao hơn giá bán. Không giảm giá thì để trống.' : ''
    })
    return compactErrors(found)
  }

  async function submit(event) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    setSubmitError('')
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0]
      document.getElementById(first)?.focus()
      return
    }

    const body = {
      name: form.name.trim(),
      categoryId: Number(form.categoryId),
      flowers: form.flowers.trim() || null,
      description: form.description.trim() || null,
      petalColor: form.petalColor,
      imageUrl: form.imageUrl || null,
      extraImages: form.imageUrl ? form.extraImages : [],
      badge: form.badge || null,
      isSoldOut: form.isSoldOut,
      isHidden: form.isHidden,
      occasions: form.occasions,
      options: form.options.map((option) => ({
        id: option.id,
        unit: option.unit,
        label: option.label.trim() || null,
        price: Number(option.price),
        costPrice: option.costPrice === '' ? null : Number(option.costPrice),
        originalPrice: option.originalPrice === '' ? null : Number(option.originalPrice),
      })),
    }

    setSaving(true)
    try {
      if (isNew) await createProduct(body)
      else await updateProduct(product.id, body)
      // Đang lập phiếu nhập thì quay lại phiếu.
      navigate(new URLSearchParams(window.location.search).get('ve') === 'nhap-hang' ? '/quan-ly/nhap-hang?moi=1' : '/quan-ly/hoa')
    } catch (failure) {
      setErrors(getFieldErrors(failure))
      setSubmitError(getErrorMessage(failure))
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Xóa hẳn "${product.name}"? Phiếu nhập cũ vẫn được giữ.\nNếu chỉ tạm không bán, hãy bật "Ẩn khỏi bảng giá".`)) return
    setSaving(true)
    try {
      await deleteProduct(product.id)
      navigate('/quan-ly/hoa')
    } catch (failure) {
      setSubmitError(getErrorMessage(failure))
      setSaving(false)
    }
  }

  const preview = { ...form, id: product?.id ?? 0, options: form.options }

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <BackLink />
      <div className="page-head">
        <h1>{isNew ? 'Thêm mặt hàng' : product.name}</h1>
      </div>

      <section className="panel editor__photo">
        <div className="photo-frame">
          {form.imageUrl ? <img src={assetUrl(form.imageUrl)} alt={`Ảnh ${form.name}`} /> : <ProductImage product={preview} />}
        </div>
        <div className="editor__photo-actions">
          <input ref={fileInput} type="file" accept="image/*" className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={pickPhoto} />
          <button type="button" className="btn btn--dark" disabled={photo.busy} onClick={() => fileInput.current?.click()}>
            <Icon name="camera" size={20} /> {photo.busy ? 'Đang tải ảnh...' : form.imageUrl ? 'Đổi ảnh' : 'Chụp / chọn ảnh'}
          </button>
          {form.imageUrl && (
            <button type="button" className="link-button link-button--danger" onClick={removeMain}>
              {form.extraImages.length > 0 ? 'Bỏ ảnh chính này' : 'Bỏ ảnh, dùng hình vẽ'}
            </button>
          )}
          {photo.error && (
            <p className="field__error" role="alert">
              {photo.error}
            </p>
          )}
          {!form.imageUrl && (
            <div className="field">
              <span className="field-label" id="color-label">
                Màu hình vẽ (khi chưa có ảnh)
              </span>
              <div className="swatches" role="radiogroup" aria-labelledby="color-label">
                {COLORS.map((color) => (
                  <label key={color.hex} className="swatch" title={color.name}>
                    <input type="radio" name="petalColor" value={color.hex} checked={form.petalColor === color.hex} onChange={onInput} />
                    <span style={{ background: color.hex }} aria-hidden="true" />
                    <span className="visually-hidden">{color.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
        {form.imageUrl && (
          <div className="editor__extras">
            <span className="field-label" id="extras-label">
              Ảnh chụp thêm ({form.extraImages.length}/{MAX_EXTRA_IMAGES})
            </span>
            <p className="field__hint">Góc khác, cận cảnh, lúc khách nhận. Khách vuốt ngang để xem ở trang mẫu.</p>
            <ul className="extra-photos" aria-labelledby="extras-label">
              {form.extraImages.map((url, index) => (
                <li key={url}>
                  <img src={assetUrl(url)} alt={`Ảnh chụp thêm ${index + 1}`} />
                  <button type="button" className="link-button" onClick={() => makeMain(url)}>
                    Làm ảnh chính
                  </button>
                  <button type="button" className="link-button link-button--danger" onClick={() => removeExtra(url)}>
                    Gỡ
                  </button>
                </li>
              ))}
              {form.extraImages.length < MAX_EXTRA_IMAGES && (
                <li>
                  <input ref={extraInput} type="file" accept="image/*" multiple className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={pickExtraPhotos} />
                  <button type="button" className="extra-photos__add" disabled={photo.busy} onClick={() => extraInput.current?.click()}>
                    <Icon name="plus" size={22} />
                    {photo.busy ? 'Đang tải...' : 'Thêm ảnh'}
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}
      </section>

      <section className="panel editor__fields">
        <Field id="name" label="Tên hàng" error={errors.name}>
          <input id="name" name="name" maxLength={120} placeholder="vd: Hồng đỏ Đà Lạt" value={form.name} onChange={onInput} />
        </Field>
        <div className={`field ${errors.categoryId ? 'field--invalid' : ''}`}>
          <span className="field-label" id="category-label">
            Nhóm trên bảng giá
          </span>
          <div className="chips" role="group" aria-labelledby="category-label" id="categoryId" tabIndex={-1}>
            {categories.map((category) => (
              <button key={category.id} type="button" className="chip chip--small" aria-pressed={form.categoryId === category.id} onClick={() => set('categoryId')(category.id)}>
                {category.name}
              </button>
            ))}
          </div>
          {errors.categoryId && <span className="field__error">{errors.categoryId}</span>}
        </div>
      </section>

      <section className="panel" aria-labelledby="options-title">
        <h2 id="options-title" className="editor__title">
          Cách bán và giá
        </h2>
        <p className="muted editor__hint">
          Một loại hoa bán được nhiều kiểu: lẻ từng cành, bó 10 cành, bó 20 cành... Mỗi kiểu một giá. Giá nhập chỉ chủ shop thấy. Đang giảm giá thì ghi
          giá cũ, khách sẽ thấy giá cũ gạch ngang cạnh giá bán.
        </p>
        {errors.options && (
          <p className="field__error" role="alert">
            {errors.options}
          </p>
        )}
        <ol className="option-rows">
          {form.options.map((option, index) => {
            const margin = marginPercent(Number(option.price), Number(option.costPrice))
            const prefix = `options[${index}]`
            return (
              <li key={option.key} className="option-row">
                <div className="option-row__head">
                  <div className="field">
                    <label htmlFor={`${prefix}.unit`}>Bán theo</label>
                    <select id={`${prefix}.unit`} value={option.unit} onChange={(event) => setOption(option.key, 'unit', event.target.value)}>
                      {units.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Field id={`${prefix}.label`} label="Ghi thêm (không bắt buộc)" error={errors[`${prefix}.label`]}>
                    <input
                      id={`${prefix}.label`}
                      maxLength={40}
                      placeholder={option.unit === 'cành' ? 'vd: loại 1' : 'vd: 10 cành'}
                      value={option.label}
                      onChange={(event) => setOption(option.key, 'label', event.target.value)}
                    />
                  </Field>
                  {form.options.length > 1 && (
                    <button type="button" className="option-row__remove" aria-label={`Bỏ cách bán thứ ${index + 1}`} onClick={() => removeOption(option.key)}>
                      <Icon name="trash" size={18} />
                    </button>
                  )}
                </div>
                <div className="option-row__prices">
                  <Field id={`${prefix}.price`} label="Giá bán" error={errors[`${prefix}.price`]}>
                    <MoneyInput id={`${prefix}.price`} value={option.price} onChange={(value) => setOption(option.key, 'price', value)} />
                  </Field>
                  <Field id={`${prefix}.costPrice`} label="Giá nhập" error={errors[`${prefix}.costPrice`]}>
                    <MoneyInput id={`${prefix}.costPrice`} value={option.costPrice} onChange={(value) => setOption(option.key, 'costPrice', value)} />
                  </Field>
                  <Field id={`${prefix}.originalPrice`} label="Giá cũ (nếu đang giảm)" error={errors[`${prefix}.originalPrice`]}>
                    <MoneyInput id={`${prefix}.originalPrice`} value={option.originalPrice} onChange={(value) => setOption(option.key, 'originalPrice', value)} />
                  </Field>
                </div>
                {margin !== null && option.price && (
                  <p className={`option-row__margin ${margin < 20 ? 'option-row__margin--low' : ''}`}>
                    Lãi {formatPrice(Number(option.price) - Number(option.costPrice))} mỗi {option.unit} ({margin}%)
                  </p>
                )}
              </li>
            )
          })}
        </ol>
        {form.options.length < MAX_OPTIONS && (
          <button type="button" className="btn btn--light btn--sm" onClick={addOption}>
            <Icon name="plus" size={18} /> Thêm cách bán
          </button>
        )}
      </section>

      <section className="panel editor__fields">
        <Field id="flowers" label="Gồm những hoa gì (không bắt buộc)">
          <input id="flowers" name="flowers" maxLength={200} placeholder="vd: hồng đỏ, baby trắng, lá bạc" value={form.flowers} onChange={onInput} />
        </Field>
        <Field id="description" label="Mô tả ngắn cho khách (không bắt buộc)">
          <textarea id="description" name="description" rows={2} maxLength={500} placeholder="vd: Bó hồng đỏ gói giấy đen, hợp tặng người yêu" value={form.description} onChange={onInput} />
        </Field>
        <div className="field">
          <span className="field-label" id="occasion-label">
            Hợp tặng dịp nào (không bắt buộc)
          </span>
          <div className="chips" role="group" aria-labelledby="occasion-label">
            {GIFT_OCCASIONS.map((occasion) => (
              <button key={occasion} type="button" className="chip chip--small" aria-pressed={form.occasions.includes(occasion)} onClick={() => toggleOccasion(occasion)}>
                <Emoji name={occasionEmoji(occasion)} size={18} /> {occasion}
              </button>
            ))}
          </div>
          <span className="field__hint">Khách bấm “Sinh nhật”, “Khai trương”... trên bảng giá sẽ thấy mẫu này.</span>
        </div>
        <div className="field">
          <span className="field-label" id="badge-label">
            Nhãn trên ảnh
          </span>
          <div className="chips" role="group" aria-labelledby="badge-label">
            <button type="button" className="chip chip--small" aria-pressed={!form.badge} onClick={() => set('badge')('')}>
              Không gắn
            </button>
            {BADGES.map((badge) => (
              <button key={badge.value} type="button" className="chip chip--small" aria-pressed={form.badge === badge.value} onClick={() => set('badge')(badge.value)}>
                {badge.label}
              </button>
            ))}
          </div>
          <span className="field__hint">Mẫu có nhãn được đưa lên dải “Mẫu nổi bật” ở trang chủ.</span>
        </div>
        <Switch id="isSoldOut" checked={form.isSoldOut} onChange={set('isSoldOut')} label="Tạm hết hàng" onText="Khách thấy chữ “Tạm hết”, không đặt được" offText="Đang bán" />
        <Switch id="isHidden" checked={form.isHidden} onChange={set('isHidden')} label="Ẩn khỏi bảng giá" onText="Khách không thấy hoa này" offText="Khách thấy trên bảng giá" />
      </section>

      {submitError && (
        <p className="notice notice--bad" role="alert">
          {submitError}
        </p>
      )}

      <div className="editor__bar">
        <button type="submit" className="btn btn--primary btn--lg" disabled={saving || photo.busy}>
          {saving ? 'Đang lưu...' : isNew ? 'Thêm vào bảng giá' : 'Lưu thay đổi'}
        </button>
        <Link to="/quan-ly/hoa" className="btn btn--light">
          Thôi
        </Link>
        {!isNew && (
          <button type="button" className="link-button link-button--danger editor__delete" disabled={saving} onClick={remove}>
            Xóa loại hoa này
          </button>
        )}
      </div>
    </form>
  )
}
