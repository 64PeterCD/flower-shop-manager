import { Link, useParams } from 'react-router'
import ApiState from '../../components/ApiState.jsx'
import Emoji from '../../components/Emoji.jsx'
import Icon from '../../components/Icon.jsx'
import useAuth from '../../hooks/useAuth.js'
import useCart from '../../hooks/useCart.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { cartLines } from '../../utils/cart.js'
import { telLink, zaloLink } from '../../utils/contact.js'
import { badgeLabel, cheapestOption, findProduct, occasionEmoji } from '../../utils/occasions.js'
import BuyBar from './BuyBar.jsx'
import CartBar from './CartBar.jsx'
import FloatingContact from './FloatingContact.jsx'
import FlowerCard from './FlowerCard.jsx'
import Highlights from './Highlights.jsx'
import OptionList from './OptionList.jsx'
import PriceTag from './PriceTag.jsx'
import ProductGallery from './ProductGallery.jsx'
import ShopFooter from './ShopFooter.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

// Trang một mẫu hoa (/mau/:id): các ảnh của mẫu (vuốt ngang, bấm để xem lớn), các cách bán, hợp tặng dịp nào, mẫu cùng nhóm.
// Nút chọn mẫu dính ở đáy màn hình cho tới khi khách chọn; chọn rồi thì thay bằng thanh giỏ hoa.
// Gửi link trang này qua Zalo / Facebook là khách thấy đúng mẫu.
export default function ProductDetail() {
  const { productId } = useParams()
  const { menu, loading, error, reload } = useMenu()
  const { isOwner } = useAuth()
  const cart = useCart()
  const found = findProduct(menu, productId)
  usePageTitle(found?.product.name ?? 'Mẫu hoa')

  const shop = menu?.shop
  const canOrder = Boolean(shop?.acceptingOrders)
  const { count, total } = cartLines(cart.quantities, menu)
  const cartShown = canOrder && count > 0
  const floating = !isOwner
  const picked = found ? found.product.options.some((option) => cart.quantityOf(option.id) > 0) : false
  // Chưa chọn mẫu đang xem (và mẫu còn hàng) thì đáy trang là thanh "Chọn mẫu này", kể cả khi giỏ đã có mẫu khác.
  const buyShown = canOrder && Boolean(found) && !found.product.isSoldOut && !picked
  const barShown = buyShown || cartShown
  // Có thanh ở đáy thì nút Liên hệ thu gọn vào trong thanh, không nổi đè lên nút chọn hoa.
  const docked = floating ? <FloatingContact shop={shop} docked /> : null

  let body
  if (!menu) {
    body = <ApiState loading={loading} error={error} onRetry={reload} />
  } else if (!found) {
    body = (
      <div className="empty">
        <p>Mẫu này không còn trên bảng giá. Shop có thể đã đổi mẫu khác.</p>
        <Link to="/" className="btn btn--primary btn--sm">
          Xem bảng giá
        </Link>
      </div>
    )
  } else {
    const { product, category } = found
    const zalo = shop.zaloPhone ?? shop.phone
    const related = category.products.filter((item) => item.id !== product.id).slice(0, 4)
    const many = product.options.length > 1
    body = (
      <>
        <nav className="crumbs" aria-label="Đang xem">
          <Link to="/">Bảng giá</Link>
          <span aria-hidden="true">/</span>
          <span>{category.name}</span>
        </nav>

        <div className="detail__grid">
          <ProductGallery key={product.id} product={product} />

          <div className="detail__info">
            {product.badge && !product.isSoldOut && <p className={`badge badge--inline badge--${product.badge}`}>{badgeLabel(product.badge)}</p>}
            <h1 className="detail__name">{product.name}</h1>
            <p className="detail__price">
              <PriceTag option={cheapestOption(product)} prefix={many ? 'Từ ' : ''} percent />
            </p>
            {product.isSoldOut && (
              <div className="notice notice--warn" role="status">
                <Icon name="clock" size={20} />
                <p>Mẫu này đang tạm hết. Gọi hoặc nhắn shop để hỏi ngày có lại, hoặc chọn mẫu khác.</p>
              </div>
            )}
            {product.description && <p className="detail__desc">{product.description}</p>}
            {product.flowers && (
              <p className="detail__flowers">
                <strong>Gồm:</strong> {product.flowers}
              </p>
            )}

            <h2 className="detail__subtitle" id="cach-mua">
              {many ? 'Chọn cách mua' : 'Giá'}
            </h2>
            <OptionList product={product} canOrder={canOrder} cart={cart} className="detail__options" />

            {product.occasions?.length > 0 && (
              <div className="detail__occasions">
                <span>Hợp tặng:</span>
                {product.occasions.map((item) => (
                  <Link key={item} to={`/?dip=${encodeURIComponent(item)}`} className="chip chip--small">
                    <Emoji name={occasionEmoji(item)} size={18} /> {item}
                  </Link>
                ))}
              </div>
            )}

            <Highlights shop={shop} variant="box" />

            {!isOwner && shop.phone && (
              <p className="detail__ask">
                Muốn đổi màu, thêm hoa hay hỏi giá giao? <a href={telLink(shop.phone)}>Gọi shop</a>
                {zalo && (
                  <>
                    {' '}
                    hoặc{' '}
                    <a href={zaloLink(zalo)} target="_blank" rel="noreferrer">
                      nhắn Zalo
                    </a>
                  </>
                )}
                .
              </p>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section className="detail__related" aria-labelledby="cung-nhom">
            <h2 id="cung-nhom" className="ribbon">
              Cùng nhóm {category.name.toLowerCase()}
            </h2>
            <ul className="flower-grid">
              {related.map((item) => (
                <FlowerCard key={item.id} product={item} canOrder={canOrder} cart={cart} />
              ))}
            </ul>
          </section>
        )}
      </>
    )
  }

  return (
    <div className={`shop-page ${barShown ? 'shop-page--with-cart' : ''} ${floating ? 'shop-page--float' : ''}`}>
      <ShopHeader shop={shop} compact contact={floating ? 'desktop' : false} />
      <main className="detail" data-view={found ? `/mau/${found.product.id}` : undefined}>
        {body}
      </main>
      <ShopFooter shop={shop} />
      {floating && !barShown && <FloatingContact shop={shop} />}
      {buyShown ? (
        <BuyBar
          product={found.product}
          cart={cart}
          cartCount={count}
          contact={docked}
          onChoose={() => document.getElementById('cach-mua')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        />
      ) : (
        cartShown && <CartBar count={count} total={total} contact={docked} />
      )}
    </div>
  )
}
