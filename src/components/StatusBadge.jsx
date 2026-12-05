// Nhãn trạng thái nhỏ. tone: info | ok | warn | bad
export default function StatusBadge({ label, tone = 'info' }) {
  return <span className={`badge badge--${tone}`}>{label}</span>
}
