import { useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import Lightbox from '../../components/Lightbox.jsx'
import Photo from '../../components/Photo.jsx'
import ProductImage from '../../components/ProductImage.jsx'

// Ảnh của một mẫu ở trang mẫu: nhiều ảnh thì vuốt ngang (hoặc bấm ảnh nhỏ bên dưới), bấm vào ảnh để xem lớn cả màn hình.
// Mẫu chưa có ảnh thì dùng hình vẽ minh họa.
export default function ProductGallery({ product }) {
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const track = useRef(null)
  const [current, setCurrent] = useState(0)
  const [zoomed, setZoomed] = useState(null)

  if (images.length === 0) {
    return (
      <div className={`gallery gallery--art ${product.isSoldOut ? 'gallery--out' : ''}`}>
        <ProductImage product={product} />
      </div>
    )
  }

  function show(index) {
    const node = track.current
    node.scrollTo({ left: index * node.clientWidth, behavior: 'smooth' })
  }

  function onScroll(event) {
    const node = event.currentTarget
    setCurrent(Math.round(node.scrollLeft / node.clientWidth))
  }

  return (
    <div className={`gallery ${product.isSoldOut ? 'gallery--out' : ''}`}>
      <div className="gallery__stage">
        <div className="gallery__track" ref={track} onScroll={onScroll}>
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              className="gallery__slide"
              onClick={() => setZoomed(index)}
              aria-label={`Xem lớn ảnh ${index + 1} của ${product.name}`}
            >
              <Photo
                src={src}
                eager={index === 0}
                maxWidth={1600}
                sizes="(min-width: 820px) 50vw, 100vw"
                className={index === 0 ? 'gallery__main' : ''}
              />
            </button>
          ))}
        </div>
        <span className="gallery__hint" aria-hidden="true">
          <Icon name="expand" size={18} />
          {images.length > 1 ? `${current + 1}/${images.length}` : 'Xem lớn'}
        </span>
      </div>

      {images.length > 1 && (
        <ul className="gallery__thumbs">
          {images.map((src, index) => (
            <li key={src}>
              <button type="button" aria-label={`Ảnh ${index + 1}`} aria-current={current === index} onClick={() => show(index)}>
                <Photo src={src} maxWidth={320} sizes="72px" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {zoomed !== null && (
        <Lightbox
          label={`Ảnh ${product.name}`}
          start={zoomed}
          photos={images.map((src, index) => ({ src, alt: `${product.name}, ảnh ${index + 1}` }))}
          onClose={() => setZoomed(null)}
        />
      )}
    </div>
  )
}
