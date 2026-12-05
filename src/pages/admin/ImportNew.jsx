import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getCategories } from '../../api/categories.js'
import { getErrorMessage } from '../../api/client.js'
import { createImport } from '../../api/imports.js'
import { getInventory } from '../../api/inventory.js'
import { createProduct } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import DateField from '../../components/DateField.jsx'
import Icon from '../../components/Icon.jsx'
import ImportLineCard from '../../components/ImportLineCard.jsx'
import { UNITS } from '../../data/shop.js'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice, isoFromVn, todayIso } from '../../utils/format.js'
import './Admin.css'
import '../Pages.css'

const EMPTY_NEW = { name: '', categoryId: '', unit: 'cành', color: '#d9506f' }

// Một dòng phiếu cho mặt hàng có sẵn: giá bán điền sẵn giá hiện tại, giá nhập để chủ shop gõ giá đợt này.
function lineFor({ product, costPrice }) {
  return {
    key: `p${product.id}`,
    productId: product.id,
    name: product.name,
    unit: product.unit,
    quantity: '',
    cost: '',
    sale: String(product.price || ''),
    currentSale: product.price,
    currentCost: costPrice,
    stock: product.stock,
  }
}

// Nhập hoa: ghi một đợt hoa về với giá nhập, giá bán. Lưu xong thì bảng giá đổi ngay.
export default function ImportNew() {
  usePageTitle('Quản lý · Nhập hoa')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inventoryApi = useApi(() => getInventory(), [])
  const categoriesApi = useApi(() => getCategories(), [])

  const [date, setDate] = useState(() => formatDate(todayIso()))
  const [supplier, setSupplier] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState([])
  const [newItem, setNewItem] = useState(null) // null = đóng ô "loại hoa mới"
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const nextKey = useRef(1) // khóa cho các dòng "loại hoa mới"

  const inventory = inventoryApi.data ?? []
  const chosen = new Set(lines.map((line) => line.productId))

  // /admin/imports/new?them=101 -> thêm sẵn loại hoa đó (bấm "Nhập thêm" ở trang Giá & kho).
  // Làm ngay lúc render khi dữ liệu vừa về (cách React khuyên dùng thay cho setState trong effect).
  const preselect = searchParams.get('them')
  const [preselected, setPreselected] = useState(false)
  if (preselect && !preselected && inventoryApi.data) {
    setPreselected(true)
    const item = inventoryApi.data.find((entry) => String(entry.product.id) === preselect)
    if (item) setLines([lineFor(item)])
  }

  function addExisting(productId) {
    const item = inventory.find((entry) => String(entry.product.id) === productId)
    if (item) setLines((current) => [...current, lineFor(item)])
    setErrors((current) => ({ ...current, lines: undefined }))
  }

  function addNewItem(event) {
    event.preventDefault()
    if (!newItem.name.trim() || !newItem.categoryId) {
      setNewItem({ ...newItem, error: 'Nhập tên và chọn danh mục.' })
      return
    }
    // Tạo khóa bên ngoài hàm cập nhật state: React (chế độ dev) gọi hàm đó hai lần.
    const line = { key: `new${nextKey.current++}`, productId: null, name: newItem.name.trim(), unit: newItem.unit, newItem, quantity: '', cost: '', sale: '' }
    setLines((current) => [...current, line])
    setNewItem(null)
    setErrors((current) => ({ ...current, lines: undefined }))
  }

  const totalQuantity = lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0)
  const totalCost = lines.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.cost || 0), 0)

  function validate() {
    const found = {}
    const iso = isoFromVn(date)
    if (!iso) found.date = 'Nhập ngày dạng dd/mm/yyyy.'
    else if (iso > todayIso()) found.date = 'Ngày nhập không được ở tương lai.'
    if (lines.length === 0) found.lines = 'Thêm ít nhất một loại hoa vào phiếu.'
    for (const line of lines) {
      const lineErrors = {}
      if (!line.sale || Number(line.sale) < 500) lineErrors.sale = 'Giá bán từ 500đ.'
      if (Number(line.quantity) > 0 && !line.cost) lineErrors.cost = 'Có số lượng thì cần giá nhập.'
      if (Object.keys(lineErrors).length > 0) found[line.key] = lineErrors
    }
    return { found, iso }
  }

  async function save() {
    const { found, iso } = validate()
    setErrors(found)
    setSaveError('')
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const ready = []
      for (const line of lines) {
        let { productId } = line
        if (!productId) {
          const created = await createProduct({
            name: line.name,
            categoryId: Number(line.newItem.categoryId),
            unit: line.unit,
            price: Number(line.sale),
            stock: 0,
            flowers: line.name,
            description: '',
            petalColor: line.newItem.color,
            featured: false,
            isHidden: false,
          })
          productId = created.id
          // Ghi lại id ngay, để bấm lưu lần nữa (nếu phiếu lỗi) không tạo trùng loại hoa.
          setLines((current) => current.map((item) => (item.key === line.key ? { ...item, productId, currentSale: created.price, stock: 0 } : item)))
        }
        ready.push({
          productId,
          quantity: Number(line.quantity || 0),
          costPrice: line.cost ? Number(line.cost) : null,
          salePrice: Number(line.sale),
        })
      }
      const receipt = await createImport({ importDate: iso, supplier: supplier.trim() || null, note: note.trim() || null, lines: ready })
      navigate('/admin/imports', { state: { saved: receipt.code } })
    } catch (error) {
      setSaveError(getErrorMessage(error))
      setSaving(false)
    }
  }

  const categories = categoriesApi.data ?? []

  return (
    <div className="import">
      <header className="admin-head">
        <h1>Nhập hoa</h1>
        <p className="muted">Ghi giá của đợt hoa vừa về. Lưu xong, bảng giá cho khách đổi ngay.</p>
      </header>

      <div className="form__row import__meta">
        <div className={`field ${errors.date ? 'field--invalid' : ''}`}>
          <label htmlFor="import-date">Ngày hoa về</label>
          <DateField id="import-date" value={date} onChange={setDate} max={todayIso()} aria-invalid={errors.date ? 'true' : undefined} />
          {errors.date && <span className="field__error" role="alert">{errors.date}</span>}
        </div>
        <div className="field">
          <label htmlFor="import-supplier">Lấy hoa ở đâu (không bắt buộc)</label>
          <input id="import-supplier" maxLength={120} value={supplier} onChange={(event) => setSupplier(event.target.value)} />
        </div>
      </div>

      <ApiState loading={inventoryApi.loading && !inventoryApi.data} error={inventoryApi.error} onRetry={inventoryApi.reload} />

      <ul className="import__lines">
        {lines.map((line) => (
          <ImportLineCard
            key={line.key}
            line={line}
            errors={errors[line.key]}
            onChange={(next) => setLines((current) => current.map((item) => (item.key === next.key ? next : item)))}
            onRemove={() => setLines((current) => current.filter((item) => item.key !== line.key))}
          />
        ))}
      </ul>

      <div className="import__add panel">
        <div className="field">
          <label htmlFor="import-pick">Thêm loại hoa vào phiếu</label>
          <select id="import-pick" value="" onChange={(event) => addExisting(event.target.value)} disabled={!inventoryApi.data}>
            <option value="">Chọn loại hoa...</option>
            {categories.map((category) => (
              <optgroup key={category.id} label={category.name}>
                {inventory
                  .filter((item) => item.product.categoryId === category.id && !chosen.has(item.product.id))
                  .map((item) => (
                    <option key={item.product.id} value={item.product.id}>
                      {item.product.name} ({formatPrice(item.product.price)}/{item.product.unit}){item.isHidden ? ' - đang ẩn' : ''}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        {newItem ? (
          <form className="form new-item" onSubmit={addNewItem}>
            <div className="form__row">
              <div className="field">
                <label htmlFor="new-name">Tên loại hoa</label>
                <input id="new-name" maxLength={120} value={newItem.name} autoFocus onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="new-category">Danh mục</label>
                <select id="new-category" value={newItem.categoryId} onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}>
                  <option value="">Chọn...</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="new-unit">Bán theo</label>
                <select id="new-unit" value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}>
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="new-color">Màu hoa</label>
                <input id="new-color" type="color" value={newItem.color} onChange={(e) => setNewItem({ ...newItem, color: e.target.value })} />
              </div>
            </div>
            {newItem.error && <p className="field__error" role="alert">{newItem.error}</p>}
            <div className="actions">
              <button type="submit" className="btn btn--dark btn--sm">Thêm vào phiếu</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => setNewItem(null)}>Hủy</button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => setNewItem({ ...EMPTY_NEW, categoryId: String(categories.find((c) => c.slug === 'hoa-canh')?.id ?? '') })}
          >
            <Icon name="plus" size={18} /> Loại hoa mới
          </button>
        )}
        {errors.lines && <p className="field__error" role="alert">{errors.lines}</p>}
      </div>

      <div className="field import__note">
        <label htmlFor="import-note">Ghi chú (không bắt buộc)</label>
        <input id="import-note" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      </div>

      <div className="savebar">
        <div>
          <p className="savebar__total">{formatPrice(totalCost)}</p>
          <p className="muted">Tiền nhập, {lines.length} loại, {totalQuantity.toLocaleString('vi-VN')} đơn vị</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu phiếu nhập'}
        </button>
        {Object.keys(errors).some((key) => errors[key]) && <p className="field__error savebar__error" role="alert">Còn chỗ chưa đúng, kiểm tra lại các ô báo đỏ.</p>}
        {saveError && <p className="field__error savebar__error" role="alert">{saveError}</p>}
      </div>
    </div>
  )
}
