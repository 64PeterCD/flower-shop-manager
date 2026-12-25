# Icon màu của shop

Hình trong thư mục này lấy từ bộ **Fluent Emoji** của Microsoft (giấy phép MIT, bản quyền Microsoft Corporation).
Bản giấy phép đi kèm trang web nằm ở `public/licenses/fluent-emoji.txt`.

- `flat/` — bản phẳng, rất nhẹ, dùng cho icon nhỏ (ô dịp tặng, dòng cam kết).
- `color/` — bản có bóng đổ, dùng cho hình lớn từ 40px (ô chọn dịp, khung "Chưa thấy mẫu ưng ý", trang theo dõi đơn).

Dùng qua `src/components/Emoji.jsx`: `<Emoji name="bouquet" size={24} />`. Tên là tên file, không có đuôi `.svg`.

Thêm icon mới: tìm tên ở https://icon-sets.iconify.design/fluent-emoji-flat/ (bản phẳng) và
https://icon-sets.iconify.design/fluent-emoji/ (bản có bóng), tải file SVG về đúng thư mục, giữ nguyên tên.
