// Chuỗi VietQR (chuẩn EMVCo của NAPAS) để app ngân hàng quét ra sẵn tài khoản, số tiền, nội dung.
// Tạo ngay trên máy khách, không gửi số tài khoản cho dịch vụ ngoài nào.

// Mã ngân hàng (BIN) theo danh sách api.vietqr.io/v2/banks, xem ngày 10/12/2026.
export const BANKS = [
  ['970436', 'Vietcombank'],
  ['970405', 'Agribank'],
  ['970418', 'BIDV'],
  ['970415', 'VietinBank'],
  ['970422', 'MB Bank'],
  ['970407', 'Techcombank'],
  ['970416', 'ACB'],
  ['970432', 'VPBank'],
  ['970423', 'TPBank'],
  ['970403', 'Sacombank'],
  ['970449', 'LPBank'],
  ['970437', 'HDBank'],
  ['970441', 'VIB'],
  ['970443', 'SHB'],
  ['970448', 'OCB'],
  ['970426', 'MSB'],
  ['970440', 'SeABank'],
  ['970431', 'Eximbank'],
  ['970428', 'Nam A Bank'],
  ['970409', 'Bac A Bank'],
  ['970412', 'PVcomBank'],
  ['970425', 'ABBANK'],
  ['970429', 'SCB'],
  ['970446', 'Co-opBank'],
  ['970452', 'KienlongBank'],
  ['970454', 'BVBank'],
  ['970424', 'Shinhan Bank'],
  ['546034', 'CAKE'],
  ['963388', 'Timo'],
]

export const bankName = (bin) => BANKS.find(([code]) => code === bin)?.[1] ?? ''

// Mỗi trường: mã 2 số + độ dài 2 số + giá trị.
const field = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`

// CRC-16/CCITT-FALSE, yêu cầu ở trường cuối (63).
export function crc16(text) {
  let crc = 0xffff
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

// Nội dung chuyển khoản: nhiều ngân hàng bỏ dấu và ký tự đặc biệt nên chỉ giữ chữ, số, khoảng trắng.
export const transferNote = (code) => code.replace(/[^A-Za-z0-9 ]/g, '')

export function vietQrPayload({ bin, account, amount, note }) {
  const receiver = field('00', bin) + field('01', account)
  const merchant = field('00', 'A000000727') + field('01', receiver) + field('02', 'QRIBFTTA')
  const body = [
    field('00', '01'),
    field('01', amount > 0 ? '12' : '11'), // 12: mã dùng cho một lần trả có sẵn số tiền
    field('38', merchant),
    field('53', '704'), // VND
    amount > 0 ? field('54', String(Math.round(amount))) : '',
    field('58', 'VN'),
    note ? field('62', field('08', transferNote(note).slice(0, 25))) : '',
    '6304',
  ].join('')
  return body + crc16(body)
}
