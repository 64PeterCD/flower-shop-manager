import Bouquet, { Stem } from './Bouquet.jsx'
import Photo from './Photo.jsx'

// Ảnh của một loại hoa: ảnh chủ shop chụp nếu có, không thì hình minh họa vẽ bằng SVG
// (hoa bán lẻ theo cành vẽ một cành, còn lại vẽ cả bó).
// sizes: chỗ hiện rộng bao nhiêu (để tải bản ảnh vừa đủ); eager: ảnh ở ngay đầu trang.
export default function ProductImage({ product, className = '', sizes, eager = false, maxWidth }) {
  if (product.imageUrl) {
    return <Photo className={`product-photo ${className}`} src={product.imageUrl} sizes={sizes} eager={eager} maxWidth={maxWidth} />
  }
  const firstUnit = product.options?.[0]?.unit
  if (firstUnit === 'cành') {
    return <Stem color={product.petalColor} flowers={product.flowers} className={className} />
  }
  return <Bouquet color={product.petalColor} flowers={product.flowers} seed={product.id} className={className} />
}
