import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { getSales } from '../../api/reports.js'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { addDaysIso, formatDate, formatPrice, todayIso } from '../../utils/format.js'
import RangeCalendar from './RangeCalendar.jsx'

function rangeOf(key) {
  const today = todayIso()
  const firstOfMonth = `${today.slice(0, 8)}01`
  if (key === 'today') return [today, today]
  if (key === 'week') return [addDaysIso(today, -6), today]
  if (key === 'month') return [firstOfMonth, today]
  const lastOfPrevious = addDaysIso(firstOfMonth, -1)
  return [`${lastOfPrevious.slice(0, 8)}01`, lastOfPrevious]
}

const RANGES = [
  ['today', 'Hôm nay'],
  ['week', '7 ngày'],
  ['month', 'Tháng này'],
  ['previous', 'Tháng trước'],
]

// Bán được bao nhiêu: tổng tiền, số đơn, theo ngày và theo món.
export default function Sales() {
  const { newCount } = useOutletContext()
  usePageTitle('Doanh thu', newCount > 0 ? `(${newCount})` : '')
  const [range, setRange] = useState('today')
  const [custom, setCustom] = useState(null) // [from, to] tự chọn trên lịch
  const [picking, setPicking] = useState(false)
  const [from, to] = range === 'custom' ? custom : rangeOf(range)

  function choose(key) {
    setRange(key)
    setPicking(false)
  }

  function pickRange(days) {
    setCustom(days)
    setRange('custom')
    setPicking(false)
  }
  const { data, loading, error, reload } = useApi(() => getSales(from, to), [from, to])
  const best = Math.max(1, ...(data?.days ?? []).map((day) => day.total))

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Doanh thu</h1>
          <p className="page-head__sub">Tính các đơn đã thu tiền hoặc đã xong, không tính đơn hủy. Bán tại quầy cũng phải lên đơn thì mới được tính.</p>
        </div>
      </div>

      <div className="chips sales-ranges" role="group" aria-label="Khoảng thời gian">
        {RANGES.map(([key, label]) => (
          <button key={key} type="button" className="chip chip--small" aria-pressed={range === key} onClick={() => choose(key)}>
            {label}
          </button>
        ))}
        <button type="button" className="chip chip--small" aria-pressed={range === 'custom'} aria-expanded={picking} onClick={() => setPicking((open) => !open)}>
          <Icon name="calendar" size={18} />
          {range === 'custom' ? `${formatDate(from)} – ${formatDate(to)}` : 'Chọn ngày'}
        </button>
      </div>

      {picking && <RangeCalendar value={[from, to]} onPick={pickRange} />}

      <ApiState loading={loading} error={error} onRetry={reload} />
      {!loading && data && (
        <>
          <section className="panel sales-total">
            <p className="muted">{from === to ? `Ngày ${formatDate(from)}` : `${formatDate(from)} – ${formatDate(to)}`}</p>
            <p className="sales-total__amount">{formatPrice(data.total)}</p>
            <p>
              <strong>{data.orders}</strong> đơn
              {data.orders > 0 && <> · trung bình {formatPrice(Math.round(data.total / data.orders))} một đơn</>}
            </p>
            {data.unpaid > 0 && <p className="sales-total__warn">Trong đó {formatPrice(data.unpaid)} chưa bấm “Đã nhận tiền”.</p>}
            {data.customWithoutAmount > 0 && (
              <p className="sales-total__warn">{data.customWithoutAmount} đơn làm theo ý chưa ghi số tiền thu: mở đơn, bấm “Chi tiết” rồi “Sửa số tiền”.</p>
            )}
          </section>

          {data.orders === 0 && <p className="empty">Chưa bán được đơn nào trong khoảng này.</p>}

          {data.days.length > 1 && (
            <section className="panel sales-block" aria-labelledby="by-day">
              <h2 id="by-day">Theo ngày</h2>
              <ul className="sales-days">
                {data.days.map((day) => (
                  <li key={day.date}>
                    <span>{formatDate(day.date).slice(0, 5)}</span>
                    <span className="sales-days__track" aria-hidden="true">
                      <span style={{ width: `${(day.total / best) * 100}%` }} />
                    </span>
                    <strong>{formatPrice(day.total)}</strong>
                    <small>{day.orders} đơn</small>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.items.length > 0 && (
            <section className="panel sales-block" aria-labelledby="by-item">
              <h2 id="by-item">Món bán nhiều tiền nhất</h2>
              <p className="muted">Tính theo giá trên bảng giá lúc đặt.</p>
              <ol className="sales-items">
                {data.items.map((item) => (
                  <li key={`${item.productName}-${item.optionName}`}>
                    <span>
                      {item.productName} <small>({item.optionName})</small>
                    </span>
                    <span>× {item.quantity}</span>
                    <strong>{formatPrice(item.total)}</strong>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </>
  )
}
