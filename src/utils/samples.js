// Câu mẫu khách bấm để điền nhanh lời ghi thiệp và chữ băng rôn, xếp theo dịp tặng.
// Chỉ là gợi ý: khách sửa lại hoặc tự viết đều được.

export const CARD_SAMPLES = {
  'Sinh nhật': [
    'Chúc mừng sinh nhật! Tuổi mới thật nhiều sức khỏe, niềm vui và may mắn.',
    'Sinh nhật vui vẻ nhé! Mong mọi điều tốt đẹp nhất sẽ đến với bạn.',
    'Chúc mẹ sinh nhật vui vẻ, luôn khỏe mạnh và cười thật nhiều. Con thương mẹ.',
  ],
  'Tặng người yêu': ['Tặng em, người làm mỗi ngày của anh đẹp hơn.', 'Không cần dịp gì cả, chỉ là anh nhớ em.', 'Cảm ơn em vì đã luôn ở bên anh.'],
  'Kỷ niệm': ['Chúc mừng ngày kỷ niệm của chúng mình. Cảm ơn em vì tất cả.', 'Thêm một năm bên nhau. Mong mình cứ bình yên như thế này mãi.'],
  'Khai trương': [
    'Chúc mừng khai trương! Kính chúc quý cửa hàng mua may bán đắt, vạn sự hanh thông.',
    'Khai trương hồng phát, khách đến đông vui, làm ăn thuận lợi.',
  ],
  'Tốt nghiệp': ['Chúc mừng tốt nghiệp! Chúc bạn vững bước trên chặng đường mới.', 'Bao năm đèn sách đã có quả ngọt. Cả nhà tự hào về con.'],
  'Cưới hỏi': ['Chúc hai bạn trăm năm hạnh phúc, sớm có tin vui.', 'Chúc mừng ngày trọng đại. Mong hai bạn luôn yêu thương và nhường nhịn nhau.'],
  'Chia buồn': ['Thành kính phân ưu cùng gia đình.', 'Xin chia buồn cùng gia đình. Cầu mong người ra đi được an nghỉ.'],
  'Cảm ơn': ['Cảm ơn cô vì những điều cô đã dạy chúng em.', 'Cảm ơn bạn rất nhiều. Chúc bạn luôn vui và khỏe.'],
}

// Băng rôn thường hai phần: câu chúc và tên người / đơn vị gửi. Câu mẫu chỉ có câu chúc, khách ghi thêm tên.
export const BANNER_SAMPLES = {
  'Khai trương': ['Chúc mừng khai trương', 'Khai trương hồng phát', 'Mã đáo thành công', 'Phát tài phát lộc'],
  'Chia buồn': ['Thành kính phân ưu', 'Vô cùng thương tiếc', 'Kính viếng'],
  'Chúc mừng': ['Chúc mừng tốt nghiệp', 'Chúc mừng sinh nhật', 'Trăm năm hạnh phúc', 'Chúc mừng tân gia'],
}

export const BANNER_MAX = 200

// Giỏ có kệ / lẵng / vòng hoa, hoặc khách chọn dịp khai trương / chia buồn: nhiều khả năng cần băng rôn, nên mở sẵn ô nhập.
export function bannerLikely(lines, occasion) {
  if (occasion === 'Khai trương' || occasion === 'Chia buồn') return true
  return lines.some(({ option, product }) => option.unit === 'kệ' || option.unit === 'lẵng' || /kệ|lẵng|vòng hoa|khai trương|viếng|chia buồn/i.test(product.name))
}
