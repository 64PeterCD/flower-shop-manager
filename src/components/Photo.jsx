import { PHOTO_WIDTHS, photoUrl } from '../utils/photo.js'

function markReady(node) {
  if (node) node.dataset.ready = ''
}

// Ảnh chủ shop tải lên. Trình duyệt tự chọn bản vừa với chỗ hiện (sizes), ảnh hiện dần khi tải xong
// để khung chờ phía sau (nền của thẻ bọc ngoài) không bị giật.
// maxWidth: bản lớn nhất được phép tải; eager: ảnh nằm ngay đầu trang, tải trước.
export default function Photo({ src, alt = '', sizes = '50vw', eager = false, maxWidth = 1080, className = '', ...rest }) {
  const widths = PHOTO_WIDTHS.filter((width) => width <= maxWidth)
  return (
    <img
      {...rest}
      className={`photo ${className}`}
      src={photoUrl(src, Math.min(640, widths[widths.length - 1]))}
      srcSet={widths.map((width) => `${photoUrl(src, width)} ${width}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      ref={(node) => {
        if (node?.complete && node.naturalWidth > 0) markReady(node)
      }}
      onLoad={(event) => markReady(event.currentTarget)}
      onError={(event) => markReady(event.currentTarget)}
    />
  )
}
