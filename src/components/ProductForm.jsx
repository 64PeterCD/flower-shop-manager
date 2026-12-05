import { useState } from 'react'
import { getErrorMessage } from '../api/client.js'
import { UNITS } from '../data/shop.js'
import { toDigits } from '../utils/format.js'
import MoneyInput from './MoneyInput.jsx'

const EMPTY = {
  name: '',
  categoryId: '',
  unit: 'bó',
  price: '',
  stock: '',
  flowers: '',
  description: '',
  petalColor: '#d9506f',
  featured: false,
  isHidden: false,
}

function toValues(item) {
  if (!item) return EMPTY
  const { product, isHidden } = item
  return { ...EMPTY, ...product, categoryId: String(product.categoryId), price: String(product.price), stock: String(product.stock), isHidden }
}

// Form dùng chung cho thêm mới (initial = null) và chỉnh sửa (initial = mục trong kho).
// Nhập hàng hằng ngày dùng trang "Nhập hoa"; form này để sửa thông tin mặt hàng.
export default function ProductForm({ categories, initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toValues(initial))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value, type, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!values.price) {
      setError('Vui lòng nhập giá bán.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({
        name: values.name.trim(),
        categoryId: Number(values.categoryId),
        unit: values.unit,
        price: Number(values.price),
        stock: Number(values.stock || 0),
        flowers: values.flowers.trim(),
        description: values.description.trim(),
        petalColor: values.petalColor,
        featured: values.featured,
        isHidden: values.isHidden,
      })
    } catch (err) {
      setError(getErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <form className="form panel product-form" onSubmit={handleSubmit}>
      <h3>{initial ? `Sửa ${initial.product.name}` : 'Thêm mặt hàng mới'}</h3>

      <div className="form__row">
        <div className="field">
          <label htmlFor="pf-name">Tên</label>
          <input id="pf-name" name="name" value={values.name} onChange={handleChange} required maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="pf-category">Danh mục</label>
          <select id="pf-category" name="categoryId" value={values.categoryId} onChange={handleChange} required>
            <option value="">Chọn danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form__row">
        <div className="field">
          <label htmlFor="pf-unit">Bán theo</label>
          <select id="pf-unit" name="unit" value={values.unit} onChange={handleChange}>
            {UNITS.map((unit) => (
              <option key={unit} value={unit}>{unit}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pf-price">Giá bán 1 {values.unit}</label>
          <MoneyInput id="pf-price" value={values.price} onChange={(price) => setValues((current) => ({ ...current, price }))} />
        </div>
        <div className="field">
          <label htmlFor="pf-stock">Còn trong kho</label>
          <input
            id="pf-stock"
            inputMode="numeric"
            value={values.stock}
            onChange={(event) => setValues((current) => ({ ...current, stock: toDigits(event.target.value) }))}
          />
        </div>
        <div className="field">
          <label htmlFor="pf-color">Màu hoa</label>
          <input id="pf-color" name="petalColor" type="color" value={values.petalColor} onChange={handleChange} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="pf-flowers">Thành phần</label>
        <input id="pf-flowers" name="flowers" value={values.flowers} onChange={handleChange} maxLength={200} />
      </div>

      <div className="field">
        <label htmlFor="pf-description">Mô tả</label>
        <textarea id="pf-description" name="description" value={values.description} onChange={handleChange} maxLength={1000} />
      </div>

      <label className="check">
        <input type="checkbox" name="featured" checked={values.featured} onChange={handleChange} />
        Hiện ở mục "Sản phẩm nổi bật" trên trang chủ
      </label>
      <label className="check">
        <input type="checkbox" name="isHidden" checked={values.isHidden} onChange={handleChange} />
        Ẩn khỏi bảng giá và trang web (ngừng bán)
      </label>

      {error && <p className="field__error" role="alert">{error}</p>}

      <div className="actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Đang lưu...' : initial ? 'Lưu thay đổi' : 'Thêm mặt hàng'}
        </button>
        <button type="button" className="btn btn--outline" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}
