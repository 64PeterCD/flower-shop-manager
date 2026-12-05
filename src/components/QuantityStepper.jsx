import Icon from './Icon.jsx'

// Nút - số + để chỉnh số lượng; bấm "-" ở 1 thì bỏ khỏi giỏ.
export default function QuantityStepper({ value, onChange, label, size = 'md' }) {
  return (
    <div className={`stepper stepper--${size}`} role="group" aria-label={`Số lượng ${label}`}>
      <button type="button" className="stepper__button" onClick={() => onChange(value - 1)} aria-label={value === 1 ? `Bỏ ${label}` : `Bớt một ${label}`}>
        <Icon name={value === 1 ? 'trash' : 'minus'} size={18} />
      </button>
      <output className="stepper__value" aria-live="polite">
        {value}
      </output>
      <button type="button" className="stepper__button" onClick={() => onChange(value + 1)} aria-label={`Thêm một ${label}`}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
