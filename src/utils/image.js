// Thu nhỏ ảnh chụp từ điện thoại (thường 3-8 MB) thành JPEG khoảng 1200px trước khi tải lên:
// nhanh hơn trên mạng yếu và khách mở bảng giá cũng tải nhẹ hơn.
export async function resizeImage(file, maxSize = 1200, quality = 0.82) {
  const bitmap = await loadBitmap(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // ảnh PNG trong suốt thì nền trắng
  context.fillRect(0, 0, width, height)
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close?.()

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không đọc được ảnh này.'))), 'image/jpeg', quality)
  })
}

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      // imageOrientation: ảnh chụp dọc trên điện thoại không bị xoay ngang
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      // trình duyệt cũ không hỗ trợ tùy chọn: thử cách dưới
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } catch {
    throw new Error('Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
