# Chạy frontend và backend trong IntelliJ

Chọn **Luma Fullstack (IntelliJ)** trên thanh Run để khởi động cả frontend và backend. Cũng có thể chạy từng phần bằng **Luma Frontend (IntelliJ)** và **LumaApplication (IntelliJ)**. Nhật ký của hai tiến trình nằm trong cửa sổ Run. Dùng nút Stop của từng tab để dừng phần tương ứng. Nếu một phần đã chạy, có thể chạy riêng phần còn lại.

Frontend tại http://127.0.0.1:5174. Backend tại http://127.0.0.1:8081. Cấu hình này dùng cổng riêng để có thể hoạt động cùng Docker. Website Docker tại http://127.0.0.1:5173 vẫn kết nối backend Docker cổng 8080.

Frontend chạy script `dev:ide` trong `web/package.json`. Vite dùng mode `ide` và chuyển tiếp `/api`, `/media`, `/actuator` đến backend IntelliJ cổng 8081. Khi sửa React, giao diện tự cập nhật. Có thể mở terminal tại thư mục `web` và chạy `npm run dev:ide` nếu cần. Cấu hình IntelliJ lưu tại `.idea/runConfigurations/LumaFrontend.xml` và `LumaFullstack.xml`.

Đăng nhập tài khoản mẫu `demo@luma.local`, mật khẩu mặc định `LumaDemo!2026`, hoặc dùng tài khoản đã tạo trong phiên local. Backend IntelliJ dùng cơ sở dữ liệu H2 tại `backend/.data`, độc lập với PostgreSQL trong Docker.

Backend chạy module `luma-api`, lớp `vn.luma.LumaApplication`, profile `local`, thư mục làm việc `backend` và tham số `--server.port=8081`. Có thể dùng nút Debug để đặt breakpoint Java. Kiểm tra tại http://127.0.0.1:8081/actuator/health hoặc qua proxy http://127.0.0.1:5174/actuator/health. Phản hồi thành công có `status` bằng `UP`.

Lỗi `NoClassDefFoundError: org/apache/commons/logging/LogFactory` trước đây được xử lý bằng cách gỡ các POM thư viện dưới `.tools/repository` khỏi danh sách Maven project. Những POM đó khiến IntelliJ thay thư viện JAR bằng module nguồn không có lớp đã biên dịch. Maven chỉ liên kết `backend/pom.xml`. Thư mục `.tools` và các thư mục kết quả build đã được loại khỏi việc đánh chỉ mục của module gốc.

Khi cần nạp lại dependencies, mở cửa sổ Maven và chọn **Reload All Maven Projects**. Trong cửa sổ Maven chỉ có dự án **Luma**. Không thêm các POM dưới `.tools/repository` thành dự án Maven. Cấu hình backend lưu tại `.idea/runConfigurations/LumaApplication.xml`. Các cấu hình IDE cũ được sao lưu tại `.run/before-intellij-fix` và cấu hình frontend cũ tại `.run/before-frontend-ide`.
