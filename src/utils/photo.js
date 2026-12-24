import { assetUrl } from '../api/client.js'

// Các bề rộng API chịu thu nhỏ (ImageVariants.Widths bên API).
export const PHOTO_WIDTHS = [320, 640, 1080, 1600]

// Bản WebP thu nhỏ của một ảnh đã tải lên ("/uploads/abc.jpg?w=640"): nhẹ hơn ảnh gốc nhiều lần.
export const photoUrl = (path, width) => `${assetUrl(path)}?w=${width}`
