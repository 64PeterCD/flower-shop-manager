import { useState } from 'react'

// Câu mẫu bấm để điền vào ô lời nhắn: chọn dịp rồi bấm một câu, bấm lần nữa để bỏ.
// Khách đã tự gõ lời riêng thì ẩn đi cho gọn. collapsed: thu thành một dòng "Xem câu mẫu" cho tới khi khách mở.
// samples: { 'Sinh nhật': ['...'] }; prefer: các dịp đoán từ giỏ hoa, đưa lên đầu.
export default function SampleLines({ id, label, samples, prefer = [], value, onPick, collapsed = false }) {
  const [open, setOpen] = useState(!collapsed)
  const [picked, setPicked] = useState(null)
  const all = Object.values(samples).flat()
  const typed = value.trim()
  if (typed && !all.includes(typed)) return null

  if (!open) {
    return (
      <p className="samples__open">
        Chưa biết viết gì?{' '}
        <button type="button" className="link-button" onClick={() => setOpen(true)}>
          Xem câu mẫu
        </button>
      </p>
    )
  }

  const known = prefer.filter((occasion) => samples[occasion])
  const tabs = [...known, ...Object.keys(samples).filter((occasion) => !known.includes(occasion))]
  const active = picked ?? tabs.find((tab) => samples[tab].includes(typed)) ?? tabs[0]

  return (
    <div className="samples">
      <p className="samples__label" id={`${id}-label`}>
        {label}
      </p>
      <div className="samples__tabs" role="group" aria-labelledby={`${id}-label`}>
        {tabs.map((tab) => (
          <button key={tab} type="button" className="chip chip--small" aria-pressed={tab === active} onClick={() => setPicked(tab)}>
            {tab}
          </button>
        ))}
      </div>
      <ul className="samples__list">
        {samples[active].map((text) => (
          <li key={text}>
            <button type="button" className="samples__line" aria-pressed={typed === text} onClick={() => onPick(typed === text ? '' : text)}>
              {text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
