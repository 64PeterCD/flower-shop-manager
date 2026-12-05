import { Link, useOutletContext, useParams } from 'react-router'
import { getPriceHistory, getProduct } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import PriceChange from '../../components/PriceChange.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice } from '../../utils/format.js'

// Giá của một loại hoa qua các lần đổi (mọi cách bán), để biết mùa nào hoa lên giá.
export default function PriceHistory() {
  const { productId } = useParams()
  const { newCount } = useOutletContext()
  const { data, loading, error, status, reload } = useApi(() => Promise.all([getProduct(productId), getPriceHistory(productId)]), [productId])
  const [product, history] = data ?? []
  usePageTitle(product ? `Giá ${product.name}` : 'Lịch sử giá', newCount > 0 ? `(${newCount})` : '')

  return (
    <>
      <Link to={product ? `/quan-ly/hoa/${product.id}` : '/quan-ly/hoa'} className="back-link">
        <Icon name="back" size={18} /> {product ? product.name : 'Hoa & giá'}
      </Link>
      <ApiState loading={loading && !data} error={status === 404 ? 'Không tìm thấy loại hoa này.' : data ? null : error} onRetry={reload} />

      {product && (
        <>
          <div className="page-head">
            <h1>Lịch sử giá: {product.name}</h1>
          </div>
          <section className="panel">
            <h2 className="editor__title">Giá đang dùng</h2>
            <ul className="change-list">
              {product.options.map((option) => (
                <li key={option.id}>
                  <span className="change-list__name">{option.name}</span>
                  <span className="price-change price-change--same">
                    Bán <strong>{formatPrice(option.price)}</strong>
                  </span>
                  <span className="price-change price-change--same">Nhập {option.costPrice == null ? '—' : formatPrice(option.costPrice)}</span>
                </li>
              ))}
            </ul>
          </section>

          {history.length === 0 ? (
            <p className="empty">Chưa đổi giá lần nào kể từ khi thêm hoa.</p>
          ) : (
            <ol className="receipts">
              {history.map((entry) => (
                <li key={`${entry.receiptId}-${entry.optionId}`} className="panel receipt receipt--compact">
                  <div className="receipt__head">
                    <h2>
                      {formatDate(entry.importDate)} <span className="receipt__code">{entry.receiptCode}</span>
                    </h2>
                    {(entry.supplier || entry.note) && <p className="receipt__meta">{[entry.supplier, entry.note].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <div className="change-list__row">
                    <span className="change-list__name">{entry.optionName}</span>
                    <PriceChange label="Bán" before={entry.previousSalePrice} after={entry.salePrice} />
                    <PriceChange label="Nhập" before={entry.previousCostPrice} after={entry.costPrice} />
                    {entry.quantity > 0 && <span className="change-list__qty">× {entry.quantity}</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </>
  )
}
