import { useState } from 'react'
import { assetUrl } from '../../api/client.js'
import VietQr from '../../components/VietQr.jsx'
import { copyText } from '../../utils/contact.js'
import { formatPrice } from '../../utils/format.js'
import { bankName, transferNote } from '../../utils/vietqr.js'

// Khách mua tại quầy: số tiền, mã VietQR điền sẵn (shop đã ghi tài khoản) hoặc ảnh QR của shop, hoặc tiền mặt.
// App không tự biết tiền đã vào tài khoản chưa: người bán kiểm tra rồi bấm "Đã nhận tiền".
export default function PaymentPanel({ order }) {
  const { paymentQrUrl, paymentInfo, bankBin, bankAccount } = order.shop
  const auto = Boolean(bankBin && bankAccount) // tạo được mã có sẵn số tiền
  const note = transferNote(order.code)
  const [copied, setCopied] = useState('')
  const total = order.itemsTotal
  const transfer = auto || paymentQrUrl || paymentInfo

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
          {auto ? (
            <>
              <VietQr bin={bankBin} account={bankAccount} amount={total} note={note} className="pay__qr" />
              <p className="pay__info">
                {bankName(bankBin)} · {bankAccount}
              </p>
            </>
          ) : (
            paymentQrUrl && <img className="pay__qr" src={assetUrl(paymentQrUrl)} alt="Mã QR chuyển khoản của shop" />
          )}
          {paymentInfo && <p className="pay__info">{paymentInfo}</p>}
          <p>
            {auto && total > 0 ? 'Quét mã là có sẵn số tiền, nội dung ' : `Chuyển khoản${total > 0 ? ' đúng số tiền' : ''}, ghi nội dung `}
            <strong>{note}</strong>. Chuyển xong đưa màn hình cho người bán.
          </p>
          <div className="pay__copy">
            {total > 0 && (
              <button type="button" className="btn btn--light btn--sm" onClick={() => copy(String(total), 'số tiền')}>
                Chép số tiền
              </button>
            )}
            {auto && (
              <button type="button" className="btn btn--light btn--sm" onClick={() => copy(bankAccount, 'số tài khoản')}>
                Chép số tài khoản
              </button>
            )}
            <button type="button" className="btn btn--light btn--sm" onClick={() => copy(note, 'nội dung')}>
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
