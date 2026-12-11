import { Link } from 'react-router'
import ApiState from '../../components/ApiState.jsx'
import Icon from '../../components/Icon.jsx'
import useAuth from '../../hooks/useAuth.js'
import useMenu from '../../hooks/useMenu.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { defaultPolicy, parsePolicy } from '../../utils/policy.js'
import FloatingContact from './FloatingContact.jsx'
import ShopFooter from './ShopFooter.jsx'
import ShopHeader from './ShopHeader.jsx'
import './Shop.css'

// Chính sách đặt hoa, giao nhận, đổi hoa, bảo mật. Chủ shop sửa chữ ở Quản lý › Shop.
export default function Policy() {
  usePageTitle('Chính sách')
  const { menu, loading, error, reload } = useMenu()
  const { isOwner } = useAuth()
  const shop = menu?.shop
  const blocks = shop ? parsePolicy(shop.policy || defaultPolicy(shop)) : []

  return (
    <div className={`shop-page ${isOwner ? '' : 'shop-page--float'}`}>
      <ShopHeader shop={shop} compact contact={isOwner ? false : 'desktop'} />
      <main className="policy">
        <Link to="/" className="checkout__back">
          <Icon name="back" size={20} /> Bảng giá
        </Link>
        <h1>Chính sách của shop</h1>
        <ApiState loading={loading && !menu} error={menu ? null : error} onRetry={reload} />
        {isOwner && (
          <div className="notice" role="note">
            <Icon name="edit" size={20} />
            <p>
              {shop?.policy ? 'Đây là chính sách bạn đã viết.' : 'Đây là bản mẫu, khách đang thấy nội dung này.'} Sửa ở{' '}
              <Link to="/quan-ly/shop">Quản lý, mục Shop</Link>.
            </p>
          </div>
        )}
        {blocks.map((block, index) =>
          block.type === 'h' ? (
            <h2 key={index}>{block.text}</h2>
          ) : block.type === 'ul' ? (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          ) : (
            <p key={index}>{block.text}</p>
          ),
        )}
      </main>
      <ShopFooter shop={shop} />
      {!isOwner && <FloatingContact shop={shop} />}
    </div>
  )
}
