import { Link, useParams } from 'react-router'
import { getInventory, getPriceHistory } from '../../api/inventory.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice } from '../../utils/format.js'
import './Admin.css'

// Giá của một loại hoa thay đổi thế nào qua các đợt nhập.
export default function PriceHistory() {
  const { productId } = useParams()
  const history = useApi(() => getPriceHistory(productId), [productId])
  const inventory = useApi(() => getInventory(), [])
  const item = inventory.data?.find((entry) => String(entry.product.id) === productId)
  usePageTitle(item ? `Quản lý · Giá ${item.product.name}` : 'Quản lý · Lịch sử giá')

  return (
    <>
      <p className="breadcrumb-line"><Link to="/admin/products">Giá &amp; kho</Link> / Lịch sử giá</p>
      <header className="admin-head admin-head--row">
        <div>
          <h1>{item?.product.name ?? 'Lịch sử giá'}</h1>
          {item && (
            <p className="muted">
              Đang bán {formatPrice(item.product.price)}/{item.product.unit}
              {item.costPrice ? `, nhập gần nhất ${formatPrice(item.costPrice)}` : ''}, còn {item.product.stock}.
            </p>
          )}
        </div>
        <Link to={`/admin/imports/new?them=${productId}`} className="btn btn--primary">
          <Icon name="plus" size={18} /> Nhập thêm
        </Link>
      </header>

      <ApiState loading={history.loading && !history.data} error={history.error} onRetry={history.reload} />
      {history.data?.length === 0 && <p className="empty">Chưa có đợt nhập hay lần sửa giá nào.</p>}

      {history.data?.length > 0 && (
        <div className="panel table-wrap">
          <table className="table table--stack">
            <thead>
              <tr><th>Ngày</th><th>Số lượng</th><th>Giá nhập</th><th>Giá bán</th><th>Giá bán thay đổi</th><th>Nơi nhập / ghi chú</th></tr>
            </thead>
            <tbody>
              {history.data.map((entry) => {
                const change = entry.salePrice - entry.previousSalePrice
                return (
                  <tr key={entry.receiptId}>
                    <td><strong>{formatDate(entry.importDate)}</strong></td>
                    <td data-label="Số lượng">{entry.quantity > 0 ? entry.quantity.toLocaleString('vi-VN') : '—'}</td>
                    <td data-label="Giá nhập">{entry.costPrice ? formatPrice(entry.costPrice) : '—'}</td>
                    <td data-label="Giá bán"><strong>{formatPrice(entry.salePrice)}</strong></td>
                    <td data-label="Thay đổi" className={change > 0 ? 'up' : change < 0 ? 'down' : ''}>
                      {change === 0 ? 'Giữ nguyên' : `${change > 0 ? 'Tăng' : 'Giảm'} ${formatPrice(Math.abs(change))}`}
                    </td>
                    <td data-label="Ghi chú" className="muted">{[entry.supplier, entry.note].filter(Boolean).join(', ') || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
