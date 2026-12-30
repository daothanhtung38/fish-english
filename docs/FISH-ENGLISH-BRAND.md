# Nhận diện Fish English

Logo sử dụng nguyên ảnh PNG nền trong suốt do người dùng cung cấp, với khuôn mặt cá đeo kính và đội mũ tốt nghiệp trong khung vuông bo góc. Ảnh logo được lưu riêng tại `web/public/assets/fish-logo.png` và dùng chung cho tên thương hiệu, sidebar, header điện thoại, màn hình đăng nhập và favicon. Chữ Fish English nằm bên phải biểu tượng và được dựng bằng HTML để luôn rõ khi thay đổi kích thước. Slogan nằm dưới tên ở giao diện máy tính. Bản điện thoại hiển thị biểu tượng và tên để tiết kiệm chiều ngang.

Hai màu chính được lấy từ chữ trong ảnh, gồm xanh đậm `#1D4060` và xanh ngọc `#47ACB8`. Các chữ nhỏ và liên kết dùng xanh ngọc đậm `#267886` để tăng độ tương phản. Nền dùng trắng hoặc xanh rất nhạt. Màu trạng thái lỗi, cảnh báo và cấp độ học vẫn giữ chức năng phân biệt.

Sửa nhận diện tại `web/src/shared/Brand.tsx`, `web/src/shared/FishMascot.tsx` và `web/src/fish-theme.css`. Minh họa cá toàn thân tại `web/public/assets/fish-mascot.png` và ảnh banner trang chủ được giữ riêng. Kích thước logo là 40 px mặc định, 36 px ở sidebar, 34 px khi thu gọn sidebar và 28 px ở header điện thoại. Những trang dữ liệu mẫu và biểu tượng điều hướng cũng đã được cập nhật bảng màu. Bản sao mã nguồn trước khi đổi nằm tại `.run/before-fish-brand`.

Xem bản IntelliJ tại http://127.0.0.1:5174. Bản Docker tại http://127.0.0.1:5173 được cập nhật bằng build lại dịch vụ `web`. Tài khoản, API và dữ liệu người học giữ nguyên.
