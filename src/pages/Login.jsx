import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { getErrorMessage } from '../api/client.js'
import BrandMark from '../components/BrandMark.jsx'
import Field from '../components/Field.jsx'
import Icon from '../components/Icon.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import useAuth from '../hooks/useAuth.js'
import { cachedShopLogo, cachedShopName } from '../hooks/useMenu.js'
import usePageTitle from '../hooks/usePageTitle.js'
import { focusFirstInvalid } from '../utils/focus.js'
import { compactErrors, normalizePhone, validatePhone } from '../utils/validators.js'
import './Auth.css'

// Chỉ chủ shop đăng nhập (bằng số điện thoại). Khách không cần tài khoản.
export default function Login() {
  usePageTitle('Chủ shop đăng nhập')
  const { isOwner, login } = useAuth()
  const location = useLocation()
  // Bị chuyển tới từ trang quản lý thì đăng nhập xong quay lại đúng trang đó.
  const from = location.state?.from?.pathname ?? '/quan-ly'

  const [form, setForm] = useState({ phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isOwner) return <Navigate to={from} replace />

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = compactErrors({
      phone: validatePhone(form.phone),
      password: form.password ? '' : 'Vui lòng nhập mật khẩu.',
    })
    setErrors(found)
    setSubmitError('')
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(found, ['phone', 'password'])
      return
    }

    setSubmitting(true)
    try {
      await login(normalizePhone(form.phone), form.password)
    } catch (error) {
      setSubmitError(getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-card__head">
          <BrandMark size={56} logo={cachedShopLogo()} />
          <div>
            <p className="auth-card__shop">{cachedShopName()}</p>
            <h1>Chủ shop đăng nhập</h1>
          </div>
        </div>

        <Field id="phone" label="Số điện thoại" error={errors.phone}>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="username" value={form.phone} onChange={handleChange} />
        </Field>
        <Field id="password" label="Mật khẩu" error={errors.password}>
          <PasswordInput id="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} />
        </Field>

        {submitError && (
          <p className="field__error" role="alert">
            {submitError}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>

        <p className="auth-card__help">Quên mật khẩu? Liên hệ người cài app cho shop để đặt lại.</p>
        <Link to="/" className="auth-card__back">
          <Icon name="back" size={18} /> Về bảng giá
        </Link>
      </form>
    </main>
  )
}
