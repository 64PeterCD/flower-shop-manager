import { assetUrl } from '../api/client.js'
import Bouquet, { Stem } from './Bouquet.jsx'

// Ảnh của một loại hoa: ảnh chủ shop chụp nếu có, không thì hình minh họa vẽ bằng SVG
// (hoa bán lẻ theo cành vẽ một cành, còn lại vẽ cả bó).
export default function ProductImage({ product, className = '' }) {
  if (product.imageUrl) {
    return <img className={`product-photo ${className}`} src={assetUrl(product.imageUrl)} alt="" loading="lazy" decoding="async" />
  }
  const firstUnit = product.options?.[0]?.unit
  if (firstUnit === 'cành') {
    return <Stem color={product.petalColor} flowers={product.flowers} className={className} />
  }
  return <Bouquet color={product.petalColor} flowers={product.flowers} seed={product.id} className={className} />
}
