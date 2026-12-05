# Sắc Hoa — bảng giá và đặt hoa cho shop hoa nhỏ

App web cho **shop hoa nhỏ hoặc bán tại nhà**: khách mở link shop gửi là thấy giá và gửi đơn, **không cần tài khoản**; chỉ chủ shop đăng nhập.

React 19 + Vite + React Router + Axios. Dữ liệu lấy từ API ở project `flower-shop-api` (ASP.NET Core + PostgreSQL). Bản gốc là bài thực hành môn Lập trình web, còn nguyên ở thẻ git `ban-bai-lab`.

## Cách dùng trong shop

**Khách (online)**

1. Shop gửi link bảng giá qua Zalo / Facebook (hoặc in mã QR dán ở quầy).
2. Khách chọn hoa theo **cành** hoặc theo **bó**, hoặc bấm "Nhờ shop làm theo ý" (dịp tặng, ngân sách, màu thích).
3. Chọn lấy tại shop hay giao tận nơi, ngày, khung giờ, ghi lời nhắn thiệp, để lại tên và số điện thoại, gửi đơn.
4. Màn hình báo mã đơn, có nút chép sẵn nội dung đơn và mở Zalo của shop.

Khách không phải trả tiền trên web; shop gọi / nhắn xác nhận.

**Chủ shop**

- **Đơn:** đơn mới hiện số đếm (app đang mở thì tự hỏi mỗi phút). Mỗi đơn có nút gọi, Zalo và một nút để sang bước tiếp theo.
- **Hoa & giá:** thêm hoa, chụp ảnh, ghi các cách bán và giá nhập / giá bán; bật "Tạm hết" hoặc "Ẩn" bằng một chạm.
- **Đổi giá:** khi hoa về, gõ giá mới vào dòng cần đổi (có tự tính giá bán theo hệ số và tính giá một cành từ giá cả bó). Lưu nhầm thì hoàn tác trong Lịch sử.
- **Cho khách xem:** đưa điện thoại cho khách tại quầy, chữ to, chỉ có giá bán, không có nút đặt.
- **Shop:** tên, số điện thoại, Zalo, địa chỉ, giờ mở cửa, tạm ngưng nhận đơn, tắt giao hàng, đổi mật khẩu, đăng xuất mọi máy.

Khi không gọi được máy chủ, bảng giá vẫn hiện bản đã tải lần trước (kèm giờ lưu). Chưa phải PWA nên mất mạng hoàn toàn thì không mở mới được trang.

## Chạy project

Cần Node.js ≥ 20.19 và **API đang chạy** ở `http://localhost:5080` (xem README của `flower-shop-api`, có bước tạo tài khoản chủ shop).

```powershell
npm install
```

```powershell
npm run dev
```

Mở `http://localhost:3000`. Chủ shop đăng nhập ở `/dang-nhap` (cũng có link ở cuối bảng giá).

- Thử trên điện thoại cùng Wi-Fi: API chạy `dotnet run --launch-profile lan`, giao diện chạy `npm run dev:lan`, mở `http://<IP-của-máy>:3000`.
- API ở địa chỉ khác: sao chép `.env.example` thành `.env` và sửa `VITE_API_URL`.
- `npm run lint`, `npm run build`, `npm run preview`.

## Các trang

| URL | Trang | File |
|---|---|---|
| `/` | Bảng giá (`?xem=1`: chế độ cho khách xem tại quầy) | `pages/shop/Menu.jsx` |
| `/dat-hoa` | Gửi đơn | `pages/shop/Checkout.jsx` |
| `/dat-hoa/xong` | Đã gửi đơn | `pages/shop/OrderDone.jsx` |
| `/dang-nhap` | Chủ shop đăng nhập | `pages/Login.jsx` |
| `/quan-ly` | Đơn hàng | `pages/owner/Orders.jsx` |
| `/quan-ly/hoa`, `/quan-ly/hoa/moi`, `/quan-ly/hoa/:id` | Danh sách hoa, thêm / sửa | `pages/owner/Flowers.jsx`, `FlowerEditor.jsx` |
| `/quan-ly/doi-gia` | Hoa về, đổi giá | `pages/owner/PriceUpdate.jsx` |
| `/quan-ly/lich-su`, `/quan-ly/hoa/:id/lich-su-gia` | Lịch sử đổi giá | `pages/owner/PriceLog.jsx`, `PriceHistory.jsx` |
| `/quan-ly/shop` | Thông tin shop, tài khoản | `pages/owner/ShopSettings.jsx` |

Đường dẫn của bản lab (`/bang-gia`, `/products`, `/order`, `/login`, `/admin`) được chuyển sang trang mới.

## Cấu trúc

```
src/
  main.jsx, App.jsx    điểm vào và bảng route
  index.css            biến màu, nút, form và thành phần dùng chung
  api/                 Axios: client.js (gắn token, đổi lỗi thành tiếng Việt) + mỗi nhóm endpoint một file
  context/             AuthProvider (phiên chủ shop), CartProvider (giỏ hoa của khách)
  hooks/               useMenu (bảng giá + bản lưu khi mất mạng), useNewOrders, useAuth, useCart, useApi
  pages/shop/          trang của khách
  pages/owner/         khu quản lý
  components/          thành phần dùng lại (ô tiền, ô ngày dd/mm/yyyy, ảnh hoa, nút tăng giảm...)
  utils/               định dạng ngày / tiền kiểu Việt, kiểm tra dữ liệu, giỏ, liên hệ Zalo, thu nhỏ ảnh
```

Ảnh chụp từ điện thoại được thu nhỏ còn khoảng 1200px ngay trên máy trước khi tải lên. Hoa chưa có ảnh thì hiện hình vẽ theo màu đã chọn.

## Đưa lên mạng

Khách ở ngoài chỉ đặt được khi app đã lên hosting có HTTPS. Hosting tĩnh cần cấu hình trả `index.html` cho mọi đường dẫn, và đặt `VITE_API_URL` trỏ tới API lúc build.

## Chưa có

Thanh toán online, thông báo đơn mới khi app đang đóng, cài lên màn hình chính như app (PWA), nhiều nhân viên, báo cáo doanh thu.
