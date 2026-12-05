import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { getImports, undoImport } from '../../api/imports.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import PriceChange from '../../components/PriceChange.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { formatDate, formatDateTime, formatPrice } from '../../utils/format.js'

// Các lần đổi giá gần đây (mới nhất trước). Lần lưu nhầm thì hoàn tác được, miễn chưa đổi giá các hoa đó lần nào nữa.
export default function PriceLog() {
  const { newCount } = useOutletContext()
  usePageTitle('Lịch sử đổi giá', newCount > 0 ? `(${newCount})` : '')
  const { data, loading, error, reload } = useApi(getImports)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  async function undo(receipt) {
    if (!window.confirm(`Hoàn tác ${receipt.code}? ${receipt.lines.length} giá sẽ quay về như trước lần lưu này.`)) return
    setBusyId(receipt.id)
    setActionError('')
    try {
      await undoImport(receipt.id)
      reload()
    } catch (failure) {
      setActionError(getErrorMessage(failure))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Lịch sử đổi giá</h1>
          <p className="page-head__sub">Mỗi lần bấm “Lưu giá mới” hoặc sửa giá trong thông tin hoa là một dòng ở đây.</p>
        </div>
        <Link to="/quan-ly/doi-gia" className="btn btn--primary btn--sm">
          <Icon name="tag" size={18} /> Đổi giá
        </Link>
      </div>

      {actionError && (
        <p className="notice notice--bad" role="alert">
          {actionError}
        </p>
      )}
      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {data && data.length === 0 && <p className="empty">Chưa đổi giá lần nào.</p>}

      <ul className="receipts">
        {data?.map((receipt) => (
          <li key={receipt.id} className="panel receipt">
            <div className="receipt__head">
              <div>
                <h2>
                  Ngày {formatDate(receipt.importDate)} <span className="receipt__code">{receipt.code}</span>
                </h2>
                <p className="receipt__meta">
                  Lưu lúc {formatDateTime(receipt.createdAt)}
                  {receipt.supplier && ` · ${receipt.supplier}`}
                  {receipt.note && ` · ${receipt.note}`}
                </p>
              </div>
              {receipt.canUndo && (
                <button type="button" className="btn btn--light btn--sm" disabled={busyId === receipt.id} onClick={() => undo(receipt)}>
                  <Icon name="back" size={16} /> {busyId === receipt.id ? 'Đang hoàn tác...' : 'Hoàn tác'}
                </button>
              )}
            </div>
            <ul className="change-list">
              {receipt.lines.map((line) => (
                <li key={line.optionId}>
                  <Link to={`/quan-ly/hoa/${line.productId}/lich-su-gia`} className="change-list__name">
                    {line.productName} <small>({line.optionName})</small>
                  </Link>
                  <PriceChange label="Bán" before={line.previousSalePrice} after={line.salePrice} />
                  <PriceChange label="Nhập" before={line.previousCostPrice} after={line.costPrice} />
                  {line.quantity > 0 && <span className="change-list__qty">× {line.quantity}</span>}
                </li>
              ))}
            </ul>
            {receipt.totalCost > 0 && (
              <p className="receipt__total">
                Tổng tiền nhập: <strong>{formatPrice(receipt.totalCost)}</strong>
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
