import { useState } from 'react'
import { Link } from 'react-router'
import { getCategories } from '../../api/categories.js'
import { getErrorMessage } from '../../api/client.js'
import { getInventory } from '../../api/inventory.js'
import { createProduct, deleteProduct, updateProduct } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import ProductForm from '../../components/ProductForm.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { LOW_STOCK } from '../../data/shop.js'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice } from '../../utils/format.js'
import './Admin.css'

function stockLabel({ product, isHidden }) {
  if (isHidden) return 'Đang ẩn'
  if (product.stock === 0) return 'Hết hàng'
  return product.stock <= LOW_STOCK ? 'Sắp hết' : 'Còn hàng'
}

export default function AdminProducts() {
  usePageTitle('Quản lý · Giá & kho')
  const [query, setQuery] = useState('')
  // null = đóng form, 'new' = thêm mới, object = đang sửa mục đó
  const [editing, setEditing] = useState(null)
  const [actionError, setActionError] = useState('')

  const inventoryApi = useApi(() => getInventory(), [])
  const categoriesApi = useApi(() => getCategories(), [])

  const keyword = query.trim().toLowerCase()
  const visible = (inventoryApi.data ?? []).filter((item) => item.product.name.toLowerCase().includes(keyword))

  async function saveProduct(values) {
    if (editing === 'new') await createProduct(values)
    else await updateProduct(editing.product.id, values)
    setEditing(null)
    inventoryApi.reload()
  }

  async function removeProduct({ product }) {
    if (!window.confirm(`Xóa "${product.name}"?`)) return
    setActionError('')
    try {
      await deleteProduct(product.id)
      inventoryApi.reload()
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  function edit(item) {
    setEditing(item)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <header className="admin-head admin-head--row">
        <div>
          <h1>Giá &amp; kho</h1>
          <p className="muted">Giá nhập chỉ bạn thấy; khách và nhân viên chỉ thấy giá bán.</p>
        </div>
        <Link to="/admin/imports/new" className="btn btn--primary">
          <Icon name="plus" size={18} /> Nhập hoa
        </Link>
      </header>

      <div className="admin-toolbar">
        <div className="field admin-search">
          <label htmlFor="admin-search">Tìm theo tên</label>
          <input id="admin-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <button type="button" className="btn btn--outline" onClick={() => setEditing('new')} disabled={!categoriesApi.data}>
          Thêm mặt hàng
        </button>
      </div>

      {editing && categoriesApi.data && (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.product.id}
          categories={categoriesApi.data}
          initial={editing === 'new' ? null : editing}
          onSubmit={saveProduct}
          onCancel={() => setEditing(null)}
        />
      )}

      <ApiState loading={inventoryApi.loading && !inventoryApi.data} error={inventoryApi.error} onRetry={inventoryApi.reload} />
      {actionError && <p className="api-state api-state--error" role="alert">{actionError}</p>}

      {inventoryApi.data && (
        <div className="panel table-wrap">
          <table className="table table--stack">
            <thead>
              <tr><th>Mặt hàng</th><th>Giá nhập</th><th>Giá bán</th><th>Lãi</th><th>Còn</th><th>Tình trạng</th><th></th></tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const { product, costPrice } = item
                const profit = costPrice === null ? null : product.price - costPrice
                return (
                  <tr key={product.id} className={item.isHidden ? 'row--muted' : ''}>
                    <td>
                      <strong>{product.name}</strong>
                      <br />
                      <span className="muted">
                        {product.categoryName}
                        {item.lastImportDate && `, nhập ${formatDate(item.lastImportDate)}`}
                      </span>
                    </td>
                    <td data-label="Giá nhập">{costPrice === null ? <span className="muted">chưa có</span> : formatPrice(costPrice)}</td>
                    <td data-label="Giá bán"><span><strong>{formatPrice(product.price)}</strong><span className="muted">/{product.unit}</span></span></td>
                    <td data-label="Lãi" className={profit !== null && profit < 0 ? 'down' : ''}>
                      {profit === null ? '—' : `${formatPrice(profit)}${costPrice ? ` (${Math.round((profit / costPrice) * 100)}%)` : ''}`}
                    </td>
                    <td data-label="Còn">{product.stock.toLocaleString('vi-VN')}</td>
                    <td data-label="Tình trạng"><StatusBadge label={stockLabel(item)} /></td>
                    <td className="table__actions">
                      <Link to={`/admin/imports/new?them=${product.id}`} className="btn btn--dark btn--sm">Nhập thêm</Link>
                      <Link to={`/admin/products/${product.id}/prices`} className="btn btn--outline btn--sm">Lịch sử giá</Link>
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => edit(item)}>Sửa</button>
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => removeProduct(item)}>Xóa</button>
                    </td>
                  </tr>
                )
              })}
              {visible.length === 0 && (
                <tr><td colSpan="7" className="muted">Không tìm thấy mặt hàng.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
