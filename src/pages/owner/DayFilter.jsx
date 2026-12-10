import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { COLUMNS, asDate, monthCells, shiftMonth } from '../../utils/calendar.js'
import { addDaysIso, formatDate, todayIso } from '../../utils/format.js'

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
function dayName(iso, today) {
  if (iso === today) return 'Hôm nay'
  if (iso === addDaysIso(today, 1)) return 'Mai'
  if (iso === addDaysIso(today, -1)) return 'Hôm qua'
  return WEEKDAYS[asDate(iso).getDay()]
}

// Chọn ngày nhận bằng cách bấm: dải ngày gần nhất, cần ngày khác thì mở lịch tháng.
// value = null là mọi ngày. past = true cho đơn đã xong / hủy (đếm lùi về trước).
export default function DayFilter({ value, onChange, countOn, past }) {
  const today = todayIso()
  const [month, setMonth] = useState(null) // null = lịch đang đóng

  const strip = Array.from({ length: 7 }, (_, index) => addDaysIso(today, past ? -index : index))
  const days = value && !strip.includes(value) ? [value, ...strip] : strip

  function pick(iso) {
    onChange(iso)
    setMonth(null)
  }

  return (
    <div className="day-filter">
      <div className="day-filter__bar">
        <div className="day-strip" role="group" aria-label="Ngày nhận">
          <button type="button" className="day-strip__item" aria-pressed={value === null} onClick={() => pick(null)}>
            <span>Tất cả</span>
            <small>mọi ngày</small>
          </button>
          {days.map((iso) => {
            const count = countOn(iso)
            return (
              <button
                key={iso}
                type="button"
                className="day-strip__item"
                aria-pressed={value === iso}
                aria-label={`${dayName(iso, today)} ${formatDate(iso)}, ${count} đơn`}
                onClick={() => pick(iso)}
              >
                <span>{dayName(iso, today)}</span>
                <small>{formatDate(iso).slice(0, 5)}</small>
                {count > 0 && <b>{count}</b>}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="day-filter__calendar"
          aria-expanded={month !== null}
          aria-label="Mở lịch tháng"
          onClick={() => setMonth(month === null ? (value ?? today).slice(0, 7) : null)}
        >
          <Icon name="calendar" size={22} />
          <small>Lịch</small>
        </button>
      </div>

      {month !== null && (
        <div className="calendar">
          <div className="calendar__head">
            <button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}>
              ‹
            </button>
            <strong>
              Tháng {Number(month.slice(5))}/{month.slice(0, 4)}
            </strong>
            <button type="button" aria-label="Tháng sau" onClick={() => setMonth(shiftMonth(month, 1))}>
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
              const count = countOn(iso)
              return (
                <button
                  key={iso}
                  type="button"
                  className={`calendar__day ${iso === today ? 'is-today' : ''}`}
                  aria-pressed={value === iso}
                  aria-label={`${formatDate(iso)}, ${count} đơn`}
                  onClick={() => pick(iso)}
                >
                  {Number(iso.slice(8))}
                  {count > 0 && <b>{count}</b>}
                </button>
              )
            })}
          </div>
          <p className="calendar__note">Số nhỏ là số đơn nhận trong ngày đó.</p>
        </div>
      )}
    </div>
  )
}
