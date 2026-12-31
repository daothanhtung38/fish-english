# Nhận diện Fish English

Logo là khuôn mặt ếch xanh đội mũ tốt nghiệp, liếc ngang và cười nhếch mép trong khung vuông bo góc. Tên Fish English ở bên phải logo vẫn dùng chữ HTML. Khẩu hiệu chỉ hiện khi đủ chỗ.

## Tệp hình ảnh

- [Logo gốc nền trong suốt](brand/frog-logo.png) có bản dùng trên web tại `web/public/assets/frog-logo.png`. Thành phần `web/src/shared/Brand.tsx` dùng chung logo cho thanh bên, đầu trang và màn hình đăng nhập.
- Biểu tượng tab trình duyệt dùng `web/public/assets/frog-icon.png` kích thước 48 × 48 px, khai báo ở `web/index.html`.
- [Bộ bốn biểu cảm gốc](brand/frog-reactions.png) có bản WebP nền trong suốt tại `web/public/assets/frog-reactions.webp`. Thành phần `web/src/shared/FrogMascot.tsx` chọn một ô trong ảnh 2 × 2.

## Ếch trên trang chủ

Trang chủ dùng [ảnh gốc do người dùng cung cấp](../web/public/assets/home-frog-original.png), kích thước 576 × 324 px. Trong `web/src/features/home/HomeFrogMascot.tsx`, vùng hiển thị SVG bám theo viền trắng của nhân vật để ẩn phần nền xám. Tệp PNG được giữ nguyên.

Bấm vào ếch hoặc chọn nút rồi nhấn Enter hay phím cách để đổi câu thoại. Ảnh ếch đeo đồng hồ luôn được giữ nguyên.

Trang chọn mục tiêu dùng `shocked` ở bước đầu và `graduate` ở bước chọn nhịp học.

## Màu sắc và kích thước

Bảng màu trong `web/src/fish-theme.css` giữ xanh đậm `#1D4060` và xanh ngọc `#47ACB8`. Các chữ nhỏ và liên kết dùng xanh ngọc đậm `#267886`. Logo mặc định rộng 40 px, thanh bên 36 px, thanh bên thu gọn 34 px và đầu trang điện thoại 28 px.

## Kiểm tra

Mở [bản IntelliJ](http://127.0.0.1:5174/dashboard) hoặc [bản Docker](http://127.0.0.1:5173/dashboard). Dùng `docker compose up -d --build --no-deps web` tại thư mục gốc dự án để cập nhật giao diện khi API và cơ sở dữ liệu đang chạy. Chạy `npm run test:e2e -- e2e/home.spec.ts` trong thư mục `web` để kiểm tra giao diện trên máy tính và điện thoại.
