import { useState } from 'react'
import { COLUMNS, monthCells, shiftMonth } from '../../utils/calendar.js'
import { formatDate, todayIso } from '../../utils/format.js'

const MAX_DAYS = 366 // API chỉ tính tối đa một năm mỗi lần

const daysBetween = (a, b) => Math.abs(Date.parse(b) - Date.parse(a)) / 86_400_000

// Chọn khoảng ngày bằng hai lần bấm: ngày bắt đầu rồi ngày kết thúc (bấm ngược cũng được).
// value = [from, to] đang xem; onPick nhận [from, to] sau lần bấm thứ hai.
export default function RangeCalendar({ value, onPick }) {
  const today = todayIso()
  const [month, setMonth] = useState(value[1].slice(0, 7))
  const [start, setStart] = useState(null) // đã bấm ngày đầu, đang chờ ngày cuối
  const [from, to] = start ? [start, start] : value

  function press(iso) {
    if (!start) return setStart(iso)
    setStart(null)
    onPick([start, iso].sort())
  }

  return (
    <div className="calendar">
      <p className="calendar__hint" role="status">
        {start ? `Từ ${formatDate(start)}: bấm tiếp ngày cuối (bấm lại ngày đó nếu chỉ xem một ngày).` : 'Bấm ngày đầu, rồi bấm ngày cuối.'}
      </p>
      <div className="calendar__head">
        <button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}>
          ‹
        </button>
        <strong>
          Tháng {Number(month.slice(5))}/{month.slice(0, 4)}
        </strong>
        <button type="button" aria-label="Tháng sau" disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}>
          ›
        </button>
      </div>
      <div className="calendar__grid">
        {COLUMNS.map((name) => (
          <span key={name} className="calendar__weekday">
            {name}
          </span>
        ))}
        {monthCells(month).map((iso, index) => {
          if (!iso) return <span key={`blank-${index}`} />
          const edge = iso === from || iso === to
          return (
            <button
              key={iso}
              type="button"
              className={`calendar__day ${iso === today ? 'is-today' : ''} ${iso > from && iso < to ? 'is-between' : ''}`}
              aria-pressed={edge}
              aria-label={formatDate(iso)}
              disabled={iso > today || (start !== null && daysBetween(start, iso) > MAX_DAYS)}
              onClick={() => press(iso)}
            >
              {Number(iso.slice(8))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
