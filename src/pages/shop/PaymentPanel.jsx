import { useState } from 'react'
import { assetUrl } from '../../api/client.js'
import { copyText } from '../../utils/contact.js'
import { formatPrice } from '../../utils/format.js'

// Khách mua tại quầy: số tiền, mã QR của shop (nếu có) hoặc trả tiền mặt.
// App không tự biết tiền đã vào tài khoản chưa: người bán kiểm tra rồi bấm "Đã nhận tiền".
export default function PaymentPanel({ order }) {
  const { paymentQrUrl, paymentInfo } = order.shop
  const [copied, setCopied] = useState('')
  const total = order.itemsTotal
  const transfer = paymentQrUrl || paymentInfo

  async function copy(text, what) {
    setCopied((await copyText(text)) ? `Đã chép ${what}.` : 'Máy không cho chép tự động.')
  }

  return (
    <section className="panel pay" aria-labelledby="pay-title">
      <h2 id="pay-title">Trả tiền</h2>
      {total > 0 ? <p className="pay__amount">{formatPrice(total)}</p> : <p>Người bán sẽ báo giá cho bạn tại quầy.</p>}
      {total > 0 && order.budget && <p className="muted">Chưa gồm phần làm theo ý (khoảng {formatPrice(order.budget)}), người bán sẽ báo thêm.</p>}

      {transfer ? (
        <>
          {paymentQrUrl && <img className="pay__qr" src={assetUrl(paymentQrUrl)} alt="Mã QR chuyển khoản của shop" />}
          {paymentInfo && <p className="pay__info">{paymentInfo}</p>}
          <p>
            Chuyển khoản{total > 0 ? ' đúng số tiền' : ''}, ghi nội dung <strong>{order.code}</strong>, rồi đưa màn hình đã chuyển cho người bán.
          </p>
          <div className="pay__copy">
            {total > 0 && (
              <button type="button" className="btn btn--light btn--sm" onClick={() => copy(String(total), 'số tiền')}>
                Chép số tiền
              </button>
            )}
            <button type="button" className="btn btn--light btn--sm" onClick={() => copy(order.code, 'nội dung')}>
              Chép nội dung
            </button>
          </div>
          <p className="form-ok" role="status">{copied}</p>
          <p className="muted">Hoặc trả tiền mặt tại quầy.</p>
        </>
      ) : (
        <p>Trả tiền mặt tại quầy, hoặc hỏi người bán để chuyển khoản.</p>
      )}
    </section>
  )
}
