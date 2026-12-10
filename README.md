# Sắc Hoa — bảng giá và đặt hoa cho shop hoa nhỏ

App web cho **shop hoa nhỏ hoặc bán tại nhà**: khách mở link shop gửi là thấy giá và gửi đơn, **không cần tài khoản**; chỉ chủ shop đăng nhập.

React 19 + Vite + React Router + Axios. Dữ liệu lấy từ API ở project `flower-shop-api` (ASP.NET Core + PostgreSQL). Bản gốc là bài thực hành môn Lập trình web, còn nguyên ở thẻ git `ban-bai-lab`.

## Cách dùng trong shop

**Khách (online)**

1. Shop gửi link bảng giá qua Zalo / Facebook (hoặc in mã QR dán ở quầy).
2. Khách chọn hoa theo **cành** hoặc theo **bó**, hoặc bấm "Nhờ shop làm theo ý" (dịp tặng, ngân sách, màu thích).
3. Chọn **đang ở shop** (gửi đơn là thấy ngay số tiền và mã QR chuyển khoản, không bắt buộc tên / số điện thoại), **tới shop lấy** hoặc **giao tận nơi** ("càng sớm càng tốt" hay hẹn ngày giờ), ghi lời nhắn thiệp, gửi đơn.
4. Màn hình báo mã đơn, có nút chép sẵn nội dung đơn và mở Zalo của shop.

Khách không phải trả tiền trên web; shop gọi / nhắn xác nhận.

**Chủ shop**

- **Đơn:** đơn mới hiện số đếm (app đang mở thì tự hỏi mỗi 15 giây). Tab "Cần làm" là hàng đợi đánh số, làm từ trên xuống: khách ở quầy → trễ giờ → làm ngay (gấp hoặc còn dưới 2 giờ) → còn lại hôm nay → ngày mai → sau đó. Mỗi đơn ghi giờ đặt và đếm ngược; tìm theo tên / SĐT / mã / tên hoa, lọc theo ngày, cách nhận, chưa thu tiền. Mỗi đơn có nút gọi, Zalo, "Đã nhận tiền" và một nút để sang bước tiếp theo. Mã QR nhận tiền tải lên ở mục **Shop**.
- **Hoa & giá:** thêm hoa, chụp ảnh, ghi các cách bán và giá nhập / giá bán; bật "Tạm hết" hoặc "Ẩn" bằng một chạm.
- **Nhập hàng:** lập phiếu gồm đồ mua về, chia 4 loại (hoa và hàng bán; vật tư, nguyên liệu; kệ, dụng cụ; chi phí khác), xem chi tiêu trong tháng, xem lại hoặc xóa phiếu. Xóa mặt hàng khỏi bảng giá không làm mất phiếu cũ. Không đếm tồn kho.
- **Doanh thu:** tổng tiền và số đơn theo hôm nay, 7 ngày, tháng; xếp hạng món bán nhiều tiền.
- **Logo riêng:** chủ shop tải logo của mình ở trang Shop.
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
| `/quan-ly/nhap-hang` | Nhập hàng | `pages/owner/Restock.jsx` |
| `/quan-ly/doanh-thu` | Doanh thu | `pages/owner/Sales.jsx` |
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

Thanh toán online, thông báo đơn mới khi app đang đóng, cài lên màn hình chính như app (PWA), nhiều nhân viên, báo cáo lãi lỗ.
