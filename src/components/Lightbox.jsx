import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import Photo from './Photo.jsx'

// Xem ảnh lớn cả màn hình: vuốt ngang để sang ảnh khác, chụm hai ngón để phóng to, Esc hoặc bấm nút để đóng.
// photos: [{ src, alt, caption }]; start: ảnh mở đầu tiên.
export default function Lightbox({ photos, start = 0, label, onClose }) {
  const dialog = useRef(null)
  const track = useRef(null)
  const [current, setCurrent] = useState(start)

  useEffect(() => {
    // Không gọi close() khi gỡ khung: close() bắn sự kiện "close" làm khung vừa mở đã tự đóng
    // (React chạy effect hai lần lúc phát triển). Gỡ khỏi trang là trình duyệt tự đóng.
    const node = dialog.current
    // Máy cũ chưa có <dialog>.showModal: vẫn mở được, chỉ thiếu việc giữ con trỏ bàn phím trong khung.
    if (typeof node.showModal !== 'function') node.setAttribute('open', '')
    else if (!node.open) node.showModal()
    track.current.children[start]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' })
  }, [start])

  function go(step) {
    const next = Math.min(photos.length - 1, Math.max(0, current + step))
    track.current.children[next]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }

  function onScroll(event) {
    const node = event.currentTarget
    setCurrent(Math.round(node.scrollLeft / node.clientWidth))
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowRight') go(1)
    if (event.key === 'ArrowLeft') go(-1)
  }

  return (
    <dialog ref={dialog} className="lightbox" aria-label={label} onClose={onClose} onKeyDown={onKeyDown}>
      <div className="lightbox__track" ref={track} onScroll={onScroll}>
        {photos.map((photo, index) => (
          <figure key={photo.src} className="lightbox__slide">
            <Photo src={photo.src} alt={photo.alt ?? ''} maxWidth={1600} sizes="100vw" eager={index === start} />
            {photo.caption && <figcaption>{photo.caption}</figcaption>}
          </figure>
        ))}
      </div>
      <button type="button" className="lightbox__close" onClick={onClose}>
        <Icon name="close" size={22} /> Đóng
      </button>
      {photos.length > 1 && (
        <div className="lightbox__nav">
          <button type="button" onClick={() => go(-1)} disabled={current === 0} aria-label="Ảnh trước">
            <Icon name="back" size={22} />
          </button>
          <span aria-live="polite">
            {current + 1} / {photos.length}
          </span>
          <button type="button" onClick={() => go(1)} disabled={current === photos.length - 1} aria-label="Ảnh sau">
            <Icon name="arrow" size={22} />
          </button>
        </div>
      )}
    </dialog>
  )
}
