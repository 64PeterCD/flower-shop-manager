import BrandMark from '../../components/BrandMark.jsx'
import Icon from '../../components/Icon.jsx'
import { DEFAULT_SHOP_NAME } from '../../hooks/useMenu.js'
import { telLink, zaloLink } from '../../utils/contact.js'

// Đầu trang của khách: tên shop, câu chào, nút gọi / Zalo, giờ mở cửa, địa chỉ.
export default function ShopHeader({ shop, children, compact = false, contact = true }) {
  const zalo = shop?.zaloPhone ?? shop?.phone
  return (
    <header className={`shop-head ${compact ? 'shop-head--compact' : ''}`}>
      <div className="shop-head__inner">
        <div className="shop-head__brand">
          <BrandMark size={compact ? 36 : 52} logo={shop?.logoUrl} />
          <div>
            <p className="shop-head__name">{shop?.name ?? DEFAULT_SHOP_NAME}</p>
            {!compact && shop?.tagline && <p className="shop-head__tagline">{shop.tagline}</p>}
          </div>
        </div>
        <div className="shop-head__actions">
          {contact && shop?.phone && (
            <a href={telLink(shop.phone)} className="shop-head__round" aria-label={`Gọi shop ${shop.phone}`}>
              <Icon name="phone" size={20} />
            </a>
          )}
          {contact && zalo && (
            <a href={zaloLink(zalo)} className="shop-head__round shop-head__round--zalo" target="_blank" rel="noreferrer" aria-label="Nhắn Zalo cho shop">
              <Icon name="chat" size={20} />
            </a>
          )}
          {children}
        </div>
      </div>
      {!compact && shop && (shop.openingHours || shop.address || shop.deliveryNote) && (
        <ul className="shop-head__facts">
          {shop.openingHours && (
            <li>
              <Icon name="clock" size={16} /> {shop.openingHours}
            </li>
          )}
          {shop.address && (
            <li>
              <Icon name="pin" size={16} />
              <span>
                {shop.address}
                {shop.mapUrl && (
                  <>
                    {' · '}
                    <a href={shop.mapUrl} className="shop-head__map" target="_blank" rel="noreferrer">
                      Chỉ đường
                    </a>
                  </>
                )}
              </span>
            </li>
          )}
          {shop.deliveryEnabled && shop.deliveryNote && (
            <li>
              <Icon name="truck" size={16} /> {shop.deliveryNote}
            </li>
          )}
        </ul>
      )}
    </header>
  )
}
