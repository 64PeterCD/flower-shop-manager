import { useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { telLink, zaloLink } from '../../utils/contact.js'
import { formatPhone } from '../../utils/format.js'

// Một nút "Liên hệ" nổi ở góc dưới bên phải; bấm mới bung ra Gọi / Zalo / Messenger.
// (Trước đây là ba nút tròn xếp chồng, che mất giá của cột bên phải trên điện thoại.)
// docked: nằm gọn trong thanh giỏ / thanh đặt ở đáy trang (nút tròn nhỏ), không nổi đè lên nội dung.
export default function FloatingContact({ shop, docked = false }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!shop?.phone) return null
  const zalo = shop.zaloPhone ?? shop.phone

  return (
    <div className={`dial ${open ? 'dial--open' : ''} ${docked ? 'dial--docked' : ''}`}>
      {open && <button type="button" className="dial__veil" aria-label="Đóng danh sách liên hệ" onClick={() => setOpen(false)} />}
      {open && (
        <ul className="dial__list" id="dial-list">
          <li>
            <a href={telLink(shop.phone)} className="dial__item dial__item--call">
              <Icon name="phone" size={22} /> Gọi {formatPhone(shop.phone)}
            </a>
          </li>
          <li>
            <a href={zaloLink(zalo)} className="dial__item dial__item--zalo" target="_blank" rel="noreferrer">
              <span className="dial__zalo" aria-hidden="true">
                Zalo
              </span>
              Nhắn Zalo
            </a>
          </li>
          {shop.messengerUrl && (
            <li>
              <a href={shop.messengerUrl} className="dial__item dial__item--messenger" target="_blank" rel="noreferrer">
                <Icon name="messenger" size={22} /> Nhắn Messenger
              </a>
            </li>
          )}
        </ul>
      )}
      <button type="button" className="dial__toggle" aria-expanded={open} aria-controls="dial-list" onClick={() => setOpen((value) => !value)}>
        <Icon name={open ? 'close' : 'chat'} size={22} />
        {docked ? <span className="visually-hidden">{open ? 'Đóng danh sách liên hệ' : 'Liên hệ shop'}</span> : open ? 'Đóng' : 'Liên hệ'}
      </button>
    </div>
  )
}
