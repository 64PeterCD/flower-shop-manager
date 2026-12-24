import { useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { assetUrl, getErrorMessage, getFieldErrors } from '../../api/client.js'
import { uploadImage } from '../../api/products.js'
import { getShowcase, updateShowcase } from '../../api/shop.js'
import ApiState from '../../components/ApiState.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { resizeImage } from '../../utils/image.js'
import { GIFT_OCCASIONS } from '../../utils/occasions.js'

// Giới hạn giống ShopRules.MaxReviews / MaxGalleryPhotos bên API.
const MAX_REVIEWS = 12
const MAX_GALLERY = 24

let nextKey = 0
const newKey = () => `moi-${(nextKey += 1)}`

// Chủ shop tự sửa phần trưng bày ở trang chủ: ảnh bìa theo mùa, lời khách nói, ảnh mẫu đã làm.
export default function HomeShowcase() {
  const { newCount } = useOutletContext()
  usePageTitle('Trang chủ', newCount > 0 ? `(${newCount})` : '')
  const { data, loading, error, reload } = useApi(getShowcase)

  return (
    <>
      <Link to="/quan-ly/shop" className="back-link">
        <Icon name="back" size={18} /> Thông tin shop
      </Link>
      <div className="page-head">
        <div>
          <h1>Trang chủ của shop</h1>
          <p className="page-head__sub">Ảnh bìa, lời khách nói và ảnh mẫu đã làm mà khách thấy khi mở web.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="btn btn--light btn--sm">
          <Icon name="eye" size={18} /> Xem trang chủ
        </a>
      </div>
      <ApiState loading={loading && !data} error={data ? null : error} onRetry={reload} />
      {data && <ShowcaseForm showcase={data} />}
    </>
  )
}

function ShowcaseForm({ showcase }) {
  const heroInput = useRef(null)
  const galleryInput = useRef(null)
  const reviewInput = useRef(null)
  const reviewTarget = useRef(null)

  const [form, setForm] = useState(() => ({
    heroImageUrl: showcase.heroImageUrl ?? '',
    heroTitle: showcase.heroTitle ?? '',
    heroText: showcase.heroText ?? '',
    heroOccasion: showcase.heroOccasion ?? '',
    reviews: showcase.reviews.map((review) => ({
      key: `id-${review.id}`,
      name: review.name,
      text: review.text,
      stars: review.stars,
      source: review.source ?? '',
      imageUrl: review.imageUrl ?? '',
    })),
    gallery: showcase.gallery.map((photo) => ({ key: `id-${photo.id}`, imageUrl: photo.imageUrl, caption: photo.caption ?? '' })),
  }))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ text: '', bad: false })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState('')

  const set = (name) => (value) => setForm((current) => ({ ...current, [name]: value }))
  const onInput = (event) => set(event.target.name)(event.target.value)
  const setReview = (key, name, value) =>
    setForm((current) => ({ ...current, reviews: current.reviews.map((review) => (review.key === key ? { ...review, [name]: value } : review)) }))
  const setCaption = (key, value) =>
    setForm((current) => ({ ...current, gallery: current.gallery.map((photo) => (photo.key === key ? { ...photo, caption: value } : photo)) }))

  // Tải một hoặc nhiều ảnh lên; onDone nhận đường dẫn từng ảnh. where: tên chỗ đang tải (để khóa đúng nút).
  async function upload(files, where, maxSize, onDone) {
    if (files.length === 0) return
    setUploading(where)
    setMessage({ text: '', bad: false })
    try {
      for (const file of files) onDone(await uploadImage(await resizeImage(file, maxSize)))
    } catch (failure) {
      setMessage({ text: failure.response || failure.request ? getErrorMessage(failure) : 'Không đọc được ảnh này, thử ảnh khác.', bad: true })
    } finally {
      setUploading('')
    }
  }

  function pickHero(event) {
    const files = [...(event.target.files ?? [])].slice(0, 1)
    event.target.value = ''
    upload(files, 'hero', 1800, set('heroImageUrl'))
  }

  function pickGallery(event) {
    const files = [...(event.target.files ?? [])].slice(0, MAX_GALLERY - form.gallery.length)
    event.target.value = ''
    upload(files, 'gallery', 1400, (url) => setForm((current) => ({ ...current, gallery: [...current.gallery, { key: newKey(), imageUrl: url, caption: '' }] })))
  }

  function pickReviewPhoto(event) {
    const files = [...(event.target.files ?? [])].slice(0, 1)
    event.target.value = ''
    const key = reviewTarget.current
    upload(files, `review-${key}`, 1200, (url) => setReview(key, 'imageUrl', url))
  }

  const addReview = () =>
    setForm((current) => ({ ...current, reviews: [...current.reviews, { key: newKey(), name: '', text: '', stars: 5, source: showcase.reviewSources[0] ?? '', imageUrl: '' }] }))
  const removeReview = (key) => setForm((current) => ({ ...current, reviews: current.reviews.filter((review) => review.key !== key) }))
  const removePhoto = (key) => setForm((current) => ({ ...current, gallery: current.gallery.filter((photo) => photo.key !== key) }))

  async function submit(event) {
    event.preventDefault()
    const found = {}
    form.reviews.forEach((review, index) => {
      if (!review.name.trim()) found[`reviews[${index}].name`] = 'Nhập tên khách.'
      if (!review.text.trim()) found[`reviews[${index}].text`] = 'Nhập lời khách nói.'
    })
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setMessage({ text: 'Còn ô chưa điền ở phần lời khách nói.', bad: true })
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }

    setSaving(true)
    setMessage({ text: '', bad: false })
    try {
      await updateShowcase({
        heroImageUrl: form.heroImageUrl || null,
        heroTitle: form.heroTitle.trim() || null,
        heroText: form.heroText.trim() || null,
        heroOccasion: form.heroOccasion || null,
        reviews: form.reviews.map((review) => ({
          name: review.name.trim(),
          text: review.text.trim(),
          stars: Number(review.stars),
          source: review.source || null,
          imageUrl: review.imageUrl || null,
        })),
        gallery: form.gallery.map((photo) => ({ imageUrl: photo.imageUrl, caption: photo.caption.trim() || null })),
      })
      setMessage({ text: 'Đã lưu. Khách mở trang chủ sẽ thấy ngay.', bad: false })
    } catch (failure) {
      setErrors(getFieldErrors(failure))
      setMessage({ text: getErrorMessage(failure), bad: true })
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || Boolean(uploading)

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <section className="panel settings-section" aria-labelledby="hero-title">
        <h2 id="hero-title" className="editor__title">
          <Icon name="camera" size={20} /> Ảnh bìa
        </h2>
        <p className="muted">Ảnh lớn đầu trang chủ. Đổi theo mùa: Tết, 14/2, 8/3, 20/10... Nên dùng ảnh chụp dọc, nền gọn, hoa nằm giữa.</p>
        <div className="cover-edit">
          <div className="cover-edit__frame">
            {form.heroImageUrl ? <img src={assetUrl(form.heroImageUrl)} alt="Ảnh bìa đang dùng" /> : <span>Chưa đặt ảnh bìa: trang chủ đang lấy ảnh của một mẫu nổi bật.</span>}
          </div>
          <div className="settings-actions">
            <input ref={heroInput} type="file" accept="image/*" hidden onChange={pickHero} />
            <button type="button" className="btn btn--dark btn--sm" disabled={busy} onClick={() => heroInput.current?.click()}>
              <Icon name="camera" size={18} /> {uploading === 'hero' ? 'Đang tải ảnh...' : form.heroImageUrl ? 'Đổi ảnh bìa' : 'Chọn ảnh bìa'}
            </button>
            {form.heroImageUrl && (
              <button type="button" className="link-button link-button--danger" disabled={busy} onClick={() => set('heroImageUrl')('')}>
                Bỏ ảnh bìa
              </button>
            )}
          </div>
        </div>
        <Field id="heroTitle" label="Dòng chữ lớn (để trống thì dùng tên shop)" error={errors.heroTitle}>
          <input id="heroTitle" name="heroTitle" maxLength={80} placeholder="vd: Hoa Tết 2027" value={form.heroTitle} onChange={onInput} />
        </Field>
        <Field id="heroText" label="Dòng chữ nhỏ (để trống thì dùng câu chào của shop)" error={errors.heroText}>
          <input id="heroText" name="heroText" maxLength={200} placeholder="vd: Nhận đặt kệ hoa, giỏ hoa Tết từ hôm nay" value={form.heroText} onChange={onInput} />
        </Field>
        <div className="field">
          <label htmlFor="heroOccasion">Nút trên ảnh bìa mở</label>
          <select id="heroOccasion" name="heroOccasion" value={form.heroOccasion} onChange={onInput}>
            <option value="">Tất cả mẫu và giá</option>
            {GIFT_OCCASIONS.map((occasion) => (
              <option key={occasion} value={occasion}>
                Các mẫu hoa {occasion.toLowerCase()}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="panel settings-section" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="editor__title">
          <Icon name="chat" size={20} /> Khách nói gì ({form.reviews.length}/{MAX_REVIEWS})
        </h2>
        <p className="muted">Chép đúng lời khách đã viết trên Google Maps, Zalo, Facebook. Không tự viết thay khách.</p>
        <input ref={reviewInput} type="file" accept="image/*" hidden onChange={pickReviewPhoto} />
        <ol className="review-rows">
          {form.reviews.map((review, index) => {
            const prefix = `reviews[${index}]`
            return (
              <li key={review.key} className="review-row">
                <div className="review-row__head">
                  <Field id={`${prefix}.name`} label="Tên khách" error={errors[`${prefix}.name`]}>
                    <input id={`${prefix}.name`} maxLength={60} placeholder="vd: Chị Lan" value={review.name} onChange={(event) => setReview(review.key, 'name', event.target.value)} />
                  </Field>
                  <div className="field">
                    <label htmlFor={`${prefix}.stars`}>Số sao</label>
                    <select id={`${prefix}.stars`} value={review.stars} onChange={(event) => setReview(review.key, 'stars', Number(event.target.value))}>
                      {[5, 4, 3, 2, 1].map((stars) => (
                        <option key={stars} value={stars}>
                          {stars} sao
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor={`${prefix}.source`}>Khách nói ở</label>
                    <select id={`${prefix}.source`} value={review.source} onChange={(event) => setReview(review.key, 'source', event.target.value)}>
                      {showcase.reviewSources.map((source) => (
                        <option key={source} value={source}>
                          {source}
                        </option>
                      ))}
                      <option value="">Không ghi</option>
                    </select>
                  </div>
                </div>
                <Field id={`${prefix}.text`} label="Lời khách nói" error={errors[`${prefix}.text`]}>
                  <textarea id={`${prefix}.text`} rows={3} maxLength={500} value={review.text} onChange={(event) => setReview(review.key, 'text', event.target.value)} />
                </Field>
                <div className="settings-actions">
                  {review.imageUrl && <img className="review-row__photo" src={assetUrl(review.imageUrl)} alt="Ảnh khách gửi" />}
                  <button
                    type="button"
                    className="link-button"
                    disabled={busy}
                    onClick={() => {
                      reviewTarget.current = review.key
                      reviewInput.current?.click()
                    }}
                  >
                    {uploading === `review-${review.key}` ? 'Đang tải ảnh...' : review.imageUrl ? 'Đổi ảnh' : 'Thêm ảnh khách gửi (không bắt buộc)'}
                  </button>
                  {review.imageUrl && (
                    <button type="button" className="link-button" disabled={busy} onClick={() => setReview(review.key, 'imageUrl', '')}>
                      Bỏ ảnh
                    </button>
                  )}
                  <button type="button" className="link-button link-button--danger" onClick={() => removeReview(review.key)}>
                    Gỡ lời này
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
        {form.reviews.length < MAX_REVIEWS && (
          <div className="settings-actions">
            <button type="button" className="btn btn--light btn--sm" onClick={addReview}>
              <Icon name="plus" size={18} /> Thêm lời khách nói
            </button>
          </div>
        )}
      </section>

      <section className="panel settings-section" aria-labelledby="gallery-title">
        <h2 id="gallery-title" className="editor__title">
          <Icon name="flower" size={20} /> Mẫu shop đã làm ({form.gallery.length}/{MAX_GALLERY})
        </h2>
        <p className="muted">Ảnh hoa thật shop đã cắm và giao. Ảnh thêm sau nằm ở cuối.</p>
        <input ref={galleryInput} type="file" accept="image/*" multiple hidden onChange={pickGallery} />
        <ul className="gallery-edit">
          {form.gallery.map((photo, index) => (
            <li key={photo.key}>
              <img src={assetUrl(photo.imageUrl)} alt={`Ảnh mẫu đã làm ${index + 1}`} />
              <div className="field">
                <input
                  aria-label={`Chú thích ảnh ${index + 1}`}
                  maxLength={100}
                  placeholder="Chú thích"
                  value={photo.caption}
                  onChange={(event) => setCaption(photo.key, event.target.value)}
                />
              </div>
              <button type="button" className="link-button link-button--danger" onClick={() => removePhoto(photo.key)}>
                Gỡ ảnh
              </button>
            </li>
          ))}
          {form.gallery.length < MAX_GALLERY && (
            <li>
              <button type="button" className="extra-photos__add gallery-edit__add" disabled={busy} onClick={() => galleryInput.current?.click()}>
                <Icon name="plus" size={22} />
                {uploading === 'gallery' ? 'Đang tải...' : 'Thêm ảnh'}
              </button>
            </li>
          )}
        </ul>
      </section>

      {message.text && (
        <p className={message.bad ? 'notice notice--bad' : 'form-ok'} role={message.bad ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      <div className="editor__bar">
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>
          {saving ? 'Đang lưu...' : 'Lưu trang chủ'}
        </button>
        <Link to="/quan-ly/shop" className="btn btn--light">
          Thôi
        </Link>
      </div>
    </form>
  )
}
