import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { deleteProduct, getProducts, setProductStatus } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice, marginPercent } from '../../utils/format.js'

const FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'selling', label: 'Đang bán' },
  { key: 'soldOut', label: 'Tạm hết' },
  { key: 'hidden', label: 'Đang ẩn' },
]

const matches = {
  all: () => true,
  selling: (product) => !product.isSoldOut && !product.isHidden,
  soldOut: (product) => product.isSoldOut,
  hidden: (product) => product.isHidden,
}

// Mọi loại hoa của shop kèm giá bán / giá nhập từng cách bán. Bấm "Tạm hết" / "Ẩn" là bảng giá của khách đổi ngay.
export default function Flowers() {
  const { newCount } = useOutletContext()
  usePageTitle('Hàng và giá', newCount > 0 ? `(${newCount})` : '')
  const { data, loading, error, reload } = useApi(getProducts)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [changes, setChanges] = useState({}) // { productId: { isSoldOut, isHidden } } vừa bấm, chờ tải lại
  const [actionError, setActionError] = useState('')

  const keyword = query.trim().toLowerCase()
  const products = (data ?? [])
    .map((product) => ({ ...product, ...changes[product.id] }))
    .filter(matches[filter])
    .filter((product) => `${product.name} ${product.flowers}`.toLowerCase().includes(keyword))
  const groups = []
  for (const product of products) {
    const group = groups.find((item) => item.id === product.categoryId)
    if (group) group.products.push(product)
    else groups.push({ id: product.categoryId, name: product.categoryName, products: [product] })
  }
  groups.sort((a, b) => a.id - b.id)

  async function toggle(product, field) {
    const next = { isSoldOut: product.isSoldOut, isHidden: product.isHidden, [field]: !product[field] }
    setChanges((current) => ({ ...current, [product.id]: next }))
    setActionError('')
    try {
      await setProductStatus(product.id, next)
    } catch (failure) {
      setChanges((current) => ({ ...current, [product.id]: { isSoldOut: product.isSoldOut, isHidden: product.isHidden } }))
      setActionError(getErrorMessage(failure))
    }
  }

  // Không bán nữa thì xóa hẳn; chỉ tạm nghỉ thì dùng "Ẩn" để còn giữ giá và ảnh.
  async function remove(product) {
    if (!window.confirm(`Xóa hẳn "${product.name}"? Ảnh và giá sẽ mất, không lấy lại được (phiếu nhập cũ vẫn giữ).\nNếu chỉ tạm không bán, hãy bấm "Ẩn khỏi bảng giá".`)) return
    setActionError('')
    try {
      await deleteProduct(product.id)
      reload()
    } catch (failure) {
      setActionError(getErrorMessage(failure))
    }
  }

  const total = data?.length ?? 0
  const counts = data && {
    soldOut: data.filter((product) => (changes[product.id] ?? product).isSoldOut).length,
    hidden: data.filter((product) => (changes[product.id] ?? product).isHidden).length,
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hàng và giá</h1>
          <p className="page-head__sub">
            {total} mặt hàng{counts?.soldOut ? ` · ${counts.soldOut} tạm hết` : ''}
            {counts?.hidden ? ` · ${counts.hidden} đang ẩn` : ''}. Khách chỉ thấy giá bán.
          </p>
        </div>
        <div className="page-head__actions">
          <Link to="/quan-ly/nhap-hang" className="btn btn--light btn--sm">
            <Icon name="bag" size={18} /> Nhập hàng
          </Link>
          <Link to="/quan-ly/hoa/moi" className="btn btn--primary btn--sm">
            <Icon name="plus" size={18} /> Thêm hàng
          </Link>
        </div>
      </div>

      <div className="owner-toolbar">
        <div className="menu-search">
          <Icon name="search" size={20} />
          <input type="search" aria-label="Tìm hoa" placeholder="Tìm hoa..." value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="chips" role="group" aria-label="Lọc">
          {FILTERS.map((item) => (
            <button key={item.key} type="button" className="chip chip--small" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {actionError && (
        <p className="notice notice--bad" role="alert">
          {actionError}
        </p>
      )}

      {data && products.length === 0 && (
        <div className="empty">
          <p>{total === 0 ? 'Chưa có hoa nào. Thêm loại hoa đầu tiên để khách xem giá.' : 'Không có hoa nào khớp.'}</p>
          {total === 0 && (
            <Link to="/quan-ly/hoa/moi" className="btn btn--primary">
              <Icon name="plus" size={18} /> Thêm hoa
            </Link>
          )}
        </div>
      )}

      {groups.map((group) => (
        <section key={group.id} className="owner-group" aria-label={group.name}>
          <h2>{group.name}</h2>
          <ul className="owner-flowers">
            {group.products.map((product) => (
              <li key={product.id} className={`owner-flower ${product.isHidden ? 'owner-flower--hidden' : ''}`}>
                <Link to={`/quan-ly/hoa/${product.id}`} className="owner-flower__main">
                  <span className="owner-flower__art">
                    <ProductImage product={product} />
                  </span>
                  <span className="owner-flower__body">
                    <span className="owner-flower__name">
                      {product.name}
                      {product.isSoldOut && <span className="badge badge--warn">Tạm hết</span>}
                      {product.isHidden && <span className="badge">Đang ẩn</span>}
                    </span>
                    <span className="price-list">
                      {product.options.map((option) => {
                        const margin = marginPercent(option.price, option.costPrice)
                        return (
                          <span key={option.id} className="price-list__row">
                            <span className="price-list__name">{option.name}</span>
                            <strong>{formatPrice(option.price)}</strong>
                            {option.originalPrice > option.price && <s className="price-list__was">{formatPrice(option.originalPrice)}</s>}
                            <span className="price-list__cost">
                              {option.costPrice != null ? `nhập ${formatPrice(option.costPrice)}` : 'chưa ghi giá nhập'}
                              {margin !== null && <span className={margin < 20 ? 'price-list__low' : ''}> · lãi {margin}%</span>}
                            </span>
                          </span>
                        )
                      })}
                    </span>
                    {product.lastImportDate && <span className="owner-flower__date">Nhập lần cuối {formatDate(product.lastImportDate)}</span>}
                  </span>
                </Link>
                <div className="owner-flower__toggles">
                  <button type="button" className="chip chip--small" aria-pressed={product.isSoldOut} onClick={() => toggle(product, 'isSoldOut')}>
                    Tạm hết
                  </button>
                  <button type="button" className="chip chip--small" aria-pressed={product.isHidden} onClick={() => toggle(product, 'isHidden')}>
                    Ẩn khỏi bảng giá
                  </button>
                  <button type="button" className="link-button link-button--danger owner-flower__delete" onClick={() => remove(product)} aria-label={`Xóa ${product.name}`}>
                    <Icon name="trash" size={16} /> Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
