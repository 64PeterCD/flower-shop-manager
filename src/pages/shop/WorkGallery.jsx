import { useState } from 'react'
import Lightbox from '../../components/Lightbox.jsx'
import Photo from '../../components/Photo.jsx'

// "Mẫu shop đã làm": ảnh hoa thật shop đã cắm và giao cho khách. Bấm ảnh để xem lớn.
export default function WorkGallery({ photos }) {
  const [open, setOpen] = useState(null)
  if (photos.length === 0) return null

  return (
    <section className="work" aria-labelledby="work-title">
      <div className="work__inner">
        <h2 id="work-title" className="work__title">
          Mẫu shop đã làm
        </h2>
        <p className="work__lead">Hoa thật shop đã cắm và giao cho khách. Thích mẫu nào, bạn gửi ảnh qua Zalo để shop làm giống vậy.</p>
        <ul className="work__grid">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <button type="button" className="work__item" onClick={() => setOpen(index)} aria-label={`Xem lớn: ${photo.caption ?? `ảnh ${index + 1}`}`}>
                <Photo src={photo.imageUrl} maxWidth={640} sizes="(min-width: 720px) 220px, 33vw" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open !== null && (
        <Lightbox
          label="Mẫu shop đã làm"
          start={open}
          photos={photos.map((photo) => ({ src: photo.imageUrl, alt: photo.caption ?? '', caption: photo.caption }))}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  )
}
