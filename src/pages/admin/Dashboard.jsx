import { Link } from 'react-router'
import { getImports } from '../../api/imports.js'
import { getInventory } from '../../api/inventory.js'
import { getOrders } from '../../api/orders.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { LOW_STOCK, orderStatusLabels } from '../../data/shop.js'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice, todayIso } from '../../utils/format.js'
import './Admin.css'

export default function Dashboard() {
  usePageTitle('Quản lý · Tổng quan')

  const ordersApi = useApi(() => getOrders(), [])
  const inventoryApi = useApi(() => getInventory(), [])
  const importsApi = useApi(() => getImports(), [])
  const orders = ordersApi.data
  const inventory = inventoryApi.data
  const imports = importsApi.data

  const actions = (
    <div className="quick-actions">
      <Link to="/admin/imports/new" className="btn btn--primary">
        <Icon name="plus" size={18} /> Nhập hoa
      </Link>
      <Link to="/bang-gia" className="btn btn--outline">
        <Icon name="expand" size={18} /> Mở bảng giá
      </Link>
    </div>
  )

  if (!orders || !inventory || !imports) {
    return (
      <>
        <header className="admin-head"><h1>Tổng quan</h1></header>
        {actions}
        <ApiState
          loading={ordersApi.loading || inventoryApi.loading || importsApi.loading}
          error={ordersApi.error ?? inventoryApi.error ?? importsApi.error}
          onRetry={() => {
            ordersApi.reload()
            inventoryApi.reload()
            importsApi.reload()
          }}
        />
      </>
    )
  }

  const month = todayIso().slice(0, 7)
  const spentThisMonth = imports.filter((r) => r.importDate.startsWith(month)).reduce((sum, r) => sum + r.totalCost, 0)
  const selling = inventory.filter((item) => !item.isHidden)
  const expectedProfit = selling
    .filter((item) => item.costPrice !== null)
    .reduce((sum, item) => sum + (item.product.price - item.costPrice) * item.product.stock, 0)
  const newOrders = orders.filter((order) => order.status === 'New').length
  const lowStock = selling.filter((item) => item.product.stock <= LOW_STOCK)

  const stats = [
    { label: 'Tiền nhập hoa tháng này', value: formatPrice(spentThisMonth) },
    { label: 'Lãi dự kiến trên hàng còn lại', value: formatPrice(expectedProfit) },
    { label: 'Đơn đặt mới', value: newOrders },
    { label: 'Loại sắp hết', value: lowStock.length },
  ]

  return (
    <>
      <header className="admin-head">
        <h1>Tổng quan</h1>
        <p className="muted">Hôm nay {formatDate(todayIso())}.</p>
      </header>
      {actions}

      <div className="stats">
        {stats.map((stat) => (
          <article key={stat.label} className="stat">
            <p className="stat__value">{stat.value}</p>
            <p className="stat__label">{stat.label}</p>
          </article>
        ))}
      </div>

      <div className="admin-grid">
        <section className="panel">
          <div className="panel__head">
            <h3>Đợt nhập gần đây</h3>
            <Link to="/admin/imports">Xem tất cả</Link>
          </div>
          <ul className="stock-list">
            {imports.slice(0, 5).map((receipt) => (
              <li key={receipt.id}>
                <span>
                  {formatDate(receipt.importDate)}, {receipt.lines.map((line) => line.productName).slice(0, 2).join(', ')}
                  {receipt.lines.length > 2 && ` và ${receipt.lines.length - 2} loại nữa`}
                </span>
                <span className="stock-list__qty">{receipt.totalQuantity > 0 ? formatPrice(receipt.totalCost) : 'chỉnh giá'}</span>
              </li>
            ))}
            {imports.length === 0 && <li className="muted">Chưa có đợt nhập nào. Bấm "Nhập hoa" khi hoa về.</li>}
          </ul>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h3>Cần nhập thêm</h3>
            <Link to="/admin/products">Xem kho</Link>
          </div>
          <ul className="stock-list">
            {lowStock.map((item) => (
              <li key={item.product.id}>
                <Link to={`/admin/imports/new?them=${item.product.id}`}>{item.product.name}</Link>
                <span className="stock-list__qty">còn {item.product.stock} {item.product.unit}</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="muted">Tồn kho đều ổn.</li>}
          </ul>
        </section>
      </div>

      <section className="panel admin-orders">
        <div className="panel__head">
          <h3>Đơn đặt gần đây</h3>
          <Link to="/admin/orders">Xem tất cả</Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Mã đơn</th><th>Khách</th><th>Tổng</th><th>Trạng thái</th></tr>
            </thead>
            <tbody>
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id}>
                  <td>{order.code}</td>
                  <td>{order.customerName}</td>
                  <td>{formatPrice(order.total)}</td>
                  <td><StatusBadge label={orderStatusLabels[order.status]} /></td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan="4" className="muted">Chưa có đơn nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
