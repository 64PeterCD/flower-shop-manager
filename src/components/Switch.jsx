// Công tắc bật / tắt (role="switch"), chữ bên cạnh nói rõ trạng thái hiện tại.
export default function Switch({ id, checked, onChange, label, onText, offText, disabled }) {
  return (
    <label className="switch" htmlFor={id}>
      <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
      </span>
      <span className="switch__text">
        {label && <span className="switch__label">{label}</span>}
        {(onText || offText) && <span className="switch__state">{checked ? onText : offText}</span>}
      </span>
    </label>
  )
}
