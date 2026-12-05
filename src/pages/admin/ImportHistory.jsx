import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { getImports, undoImport } from '../../api/imports.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatPrice } from '../../utils/format.js'
import './Admin.css'

export default function ImportHistory() {
  usePageTitle('Quản lý · Phiếu nhập')
  const location = useLocation()
  const { data, loading, error, reload } = useApi(() => getImports(), [])
  const [actionError, setActionError] = useState('')

  async function undo(receipt) {
    if (!window.confirm(`Hủy phiếu ${receipt.code}? Tồn kho và giá sẽ trở về như trước phiếu này.`)) return
    setActionError('')
    try {
      await undoImport(receipt.id)
      reload()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  return (
    <>
      <header className="admin-head admin-head--row">
        <div>
          <h1>Phiếu nhập</h1>
          <p className="muted">Mỗi đợt hoa về và mỗi lần sửa giá, mới nhất ở trên.</p>
        </div>
        <Link to="/admin/imports/new" className="btn btn--primary">
          <Icon name="plus" size={18} /> Nhập hoa
        </Link>
      </header>

      {location.state?.saved && (
        <p className="notice" role="status">Đã lưu phiếu {location.state.saved}. Bảng giá đã cập nhật.</p>
      )}
      <ApiState loading={loading && !data} error={error} onRetry={reload} />
      {actionError && <p className="api-state api-state--error" role="alert">{actionError}</p>}
      {data?.length === 0 && <p className="empty">Chưa có phiếu nhập nào.</p>}

      <ul className="receipts">
        {(data ?? []).map((receipt, index) => (
          <li key={receipt.id} className="panel receipt">
            <details open={index === 0}>
              <summary>
                <span>
                  <strong>{formatDate(receipt.importDate)}</strong>
                  <span className="muted"> {receipt.code}{receipt.supplier ? `, ${receipt.supplier}` : ''}</span>
                </span>
                <span className="receipt__total">
                  {receipt.totalQuantity > 0 ? formatPrice(receipt.totalCost) : 'Chỉnh giá'}
                </span>
              </summary>
              {receipt.note && <p className="muted">{receipt.note}</p>}
              <div className="table-wrap">
                <table className="table table--stack">
                  <thead>
                    <tr><th>Loại hoa</th><th>Số lượng</th><th>Giá nhập</th><th>Giá bán</th></tr>
                  </thead>
                  <tbody>
                    {receipt.lines.map((line) => (
                      <tr key={line.productId}>
                        <td><Link to={`/admin/products/${line.productId}/prices`}>{line.productName}</Link></td>
                        <td data-label="Số lượng">{line.quantity > 0 ? `${line.quantity.toLocaleString('vi-VN')} ${line.unit}` : '—'}</td>
                        <td data-label="Giá nhập">{line.costPrice ? formatPrice(line.costPrice) : '—'}</td>
                        <td data-label="Giá bán">
                          <span>
                            {formatPrice(line.salePrice)}
                            {line.salePrice !== line.previousSalePrice && <span className="muted"> (trước {formatPrice(line.previousSalePrice)})</span>}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {receipt.canUndo && (
                <button type="button" className="btn btn--outline btn--sm" onClick={() => undo(receipt)}>
                  Hủy phiếu này
                </button>
              )}
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}
