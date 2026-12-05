import Bouquet, { Stem } from './Bouquet.jsx'

// Hình minh họa của một mặt hàng: hoa bán theo cành vẽ một cành, còn lại vẽ cả bó.
export default function ProductArt({ product, className }) {
  if (product.unit === 'cành') {
    return <Stem color={product.petalColor} flowers={product.flowers} className={className} />
  }
  return <Bouquet color={product.petalColor} flowers={product.flowers} seed={product.id} className={className} />
}
