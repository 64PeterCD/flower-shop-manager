import { Link } from 'react-router'
import BrandMark from '../../components/BrandMark.jsx'
import Icon from '../../components/Icon.jsx'
import { telLink, zaloLink } from '../../utils/contact.js'
import { formatPhone } from '../../utils/format.js'
import RatingBadge from './RatingBadge.jsx'

const YEAR = new Date().getFullYear()

// Cuối trang của khách: thông tin shop, liên hệ, đường dẫn tới chính sách.
export default function ShopFooter({ shop }) {
  if (!shop) return null
  const zalo = shop.zaloPhone ?? shop.phone

  return (
    <footer className="shop-foot">
      <div className="shop-foot__inner">
        <div className="shop-foot__brand">
          <BrandMark size={60} logo={shop.logoUrl} />
          <p className="shop-foot__name">{shop.name}</p>
          {shop.tagline && <p className="shop-foot__tagline">{shop.tagline}</p>}
          <RatingBadge shop={shop} tone="dark" />
        </div>

        <div>
          <h2 className="shop-foot__title">Liên hệ</h2>
          <ul className="shop-foot__list">
            {shop.address && (
              <li>
                <Icon name="pin" size={18} />
                <span>
                  {shop.address}
                  {shop.mapUrl && (
                    <>
                      <br />
                      <a href={shop.mapUrl} target="_blank" rel="noreferrer">
                        Chỉ đường trên Google Maps
                      </a>
                    </>
                  )}
                </span>
              </li>
            )}
            {shop.phone && (
              <li>
                <Icon name="phone" size={18} />
                <a href={telLink(shop.phone)}>{formatPhone(shop.phone)}</a>
              </li>
            )}
            {zalo && (
              <li>
                <Icon name="chat" size={18} />
                <a href={zaloLink(zalo)} target="_blank" rel="noreferrer">
                  Nhắn Zalo {formatPhone(zalo)}
                </a>
              </li>
            )}
            {shop.messengerUrl && (
              <li>
                <Icon name="messenger" size={18} />
                <a href={shop.messengerUrl} target="_blank" rel="noreferrer">
                  Nhắn Messenger
                </a>
                {shop.facebookUrl && (
                  <>
                    {' · '}
                    <a href={shop.facebookUrl} target="_blank" rel="noreferrer">
                      Facebook
                    </a>
                  </>
                )}
              </li>
            )}
            {shop.openingHours && (
              <li>
                <Icon name="clock" size={18} />
                <span>{shop.openingHours}</span>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="shop-foot__title">Khách cần biết</h2>
          <ul className="shop-foot__list shop-foot__list--links">
            <li>
              <Link to="/">Bảng giá hoa</Link>
            </li>
            {shop.acceptingOrders && (
              <li>
                <Link to="/dat-hoa?theo-y=1">Nhờ shop làm bó theo ý</Link>
              </li>
            )}
            <li>
              <Link to="/chinh-sach">Chính sách đặt hoa, đổi hoa và bảo mật</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="shop-foot__bottom">
        <span>
          © {YEAR} {shop.name}
        </span>
        <Link to="/dang-nhap">Chủ shop đăng nhập</Link>
      </div>
    </footer>
  )
}
