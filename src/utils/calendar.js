// Lịch tháng tiếng Việt: tuần bắt đầu từ thứ Hai. Ngày dạng "yyyy-mm-dd", tháng dạng "yyyy-mm".
export const COLUMNS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export const asDate = (iso) => new Date(`${iso}T00:00:00`)

export const shiftMonth = (month, step) => {
  const date = asDate(`${month}-01`)
  date.setMonth(date.getMonth() + step)
  return date.toLocaleDateString('sv-SE').slice(0, 7)
}

// Các ô của một tháng; null là ô trống đầu tháng.
export function monthCells(month) {
  const first = asDate(`${month}-01`)
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const blanks = (first.getDay() + 6) % 7
  return [...Array(blanks).fill(null), ...Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)]
}
