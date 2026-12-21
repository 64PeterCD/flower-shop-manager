import Icon from '../../components/Icon.jsx'
import { telLink, zaloLink } from '../../utils/contact.js'
import { formatPhone } from '../../utils/format.js'

// Nút Zalo / Messenger / gọi nổi ở góc dưới bên phải, cuộn tới đâu cũng bấm được.
export default function FloatingContact({ shop }) {
  if (!shop?.phone) return null
  const zalo = shop.zaloPhone ?? shop.phone

  return (
    <div className="float-contact">
      <a href={zaloLink(zalo)} className="float-contact__zalo" target="_blank" rel="noreferrer" aria-label="Nhắn Zalo cho shop">
        Zalo
      </a>
      {shop.messengerUrl && (
        <a href={shop.messengerUrl} className="float-contact__messenger" target="_blank" rel="noreferrer" aria-label="Nhắn Messenger cho shop">
          <Icon name="messenger" size={26} />
        </a>
      )}
      <a href={telLink(shop.phone)} className="float-contact__call" aria-label={`Gọi shop ${formatPhone(shop.phone)}`}>
        <Icon name="phone" size={24} />
      </a>
    </div>
  )
}
