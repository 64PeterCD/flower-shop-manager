import qrcode from 'qrcode-generator'
import { vietQrPayload } from '../utils/vietqr.js'

// Vẽ mã VietQR thành SVG (nét ở mọi cỡ màn hình).
export default function VietQr({ bin, account, amount = 0, note = '', className = '' }) {
  const qr = qrcode(0, 'M') // 0: tự chọn cỡ nhỏ nhất đủ chứa
  qr.addData(vietQrPayload({ bin, account, amount, note }))
  qr.make()
  const size = qr.getModuleCount()
  const margin = 4 // viền trắng tối thiểu để máy quét nhận ra

  let path = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) path += `M${col + margin} ${row + margin}h1v1h-1z`
    }
  }

  return (
    <svg className={className} viewBox={`0 0 ${size + margin * 2} ${size + margin * 2}`} role="img" aria-label="Mã QR chuyển khoản của shop" shapeRendering="crispEdges">
      <rect width="100%" height="100%" fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  )
}
