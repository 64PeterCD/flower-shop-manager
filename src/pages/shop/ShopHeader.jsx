import { Link } from 'react-router'
import BrandMark from '../../components/BrandMark.jsx'
import Icon from '../../components/Icon.jsx'
import { DEFAULT_SHOP_NAME } from '../../hooks/useMenu.js'
import { telLink, zaloLink } from '../../utils/contact.js'
import { formatPhone } from '../../utils/format.js'

// Đầu trang của khách: dải đỏ (giờ mở cửa, địa chỉ) + logo, tên shop, nút gọi / Zalo.
// contact: true = luôn hiện nút gọi / Zalo; 'desktop' = chỉ màn hình rộng (điện thoại đã có nút nổi góc dưới); false = ẩn.
// home: bấm logo về bảng giá (tắt ở chế độ đưa khách xem tại quầy).
export default function ShopHeader({ shop, children, compact = false, contact = true, home = true }) {
  const zalo = shop?.zaloPhone ?? shop?.phone
  const brand = (
    <>
      <BrandMark size={compact ? 40 : 52} logo={shop?.logoUrl} />
      <span className="shop-head__name">{shop?.name ?? DEFAULT_SHOP_NAME}</span>
    </>
  )

  return (
    <header className={`shop-head ${compact ? 'shop-head--compact' : ''}`}>
      {!compact && shop && (shop.openingHours || shop.address) && (
        <div className="shop-top">
          <div className="shop-top__inner">
            {shop.openingHours && (
              <span>
                <Icon name="clock" size={15} /> {shop.openingHours}
              </span>
            )}
            {shop.address && (
              <span className="shop-top__address">
                <Icon name="pin" size={15} /> {shop.address}
              </span>
            )}
          </div>
        </div>
      )}
      <div className="shop-head__inner">
        {home ? (
          <Link to="/" className="shop-head__brand" aria-label={`${shop?.name ?? DEFAULT_SHOP_NAME}, về bảng giá`}>
            {brand}
          </Link>
        ) : (
          <div className="shop-head__brand">{brand}</div>
        )}
        <div className="shop-head__actions">
          {contact && (
            <div className={`shop-head__contact ${contact === 'desktop' ? 'shop-head__contact--desktop' : ''}`}>
              {shop?.phone && (
                <a href={telLink(shop.phone)} className="shop-head__call" aria-label={`Gọi shop ${formatPhone(shop.phone)}`}>
                  <Icon name="phone" size={18} />
                  <span>{formatPhone(shop.phone)}</span>
                </a>
              )}
              {zalo && (
                <a href={zaloLink(zalo)} className="shop-head__zalo" target="_blank" rel="noreferrer" aria-label="Nhắn Zalo cho shop">
                  Zalo
                </a>
              )}
            </div>
          )}
          {children}
        </div>
      </div>
    </header>
  )
}
