# Nghiệm thu giai đoạn 1

Đối chiếu chặng **Khung ứng dụng và tài khoản** trong `Luma-Lo-trinh-Java-React.html`.

| Đầu việc | Mã nguồn và kết quả |
|---|---|
| Spring Web, Security, Validation, JPA, Flyway | `backend/pom.xml`, ứng dụng chạy bằng JDK 25 và Spring Boot 4.2.1 |
| learner, identity, preference và JDBC session | Hai migration Flyway; Hibernate kiểm tra cấu trúc khi khởi động |
| Đăng ký, đăng nhập, đăng xuất, hồ sơ | `controllers/IdentityController`, `services/IdentityService`, `configs/SecurityConfig` |
| LEARNER, EDITOR, ADMIN | Kiểm tra quyền trên server, tài khoản phát triển chỉ được tạo ở local |
| React, Router, sidebar co giãn | `web/src/app`, `shared/AppShell`, `styles.css` |
| Giới thiệu, xác thực và chọn mục tiêu | `Landing`, `AuthPages`, `Goals` |
| API client, phiên, CSRF, quay lại trang yêu cầu | `api/client.ts`, `features/auth.tsx`, `app/App.tsx` |
| Lưu mục tiêu và phiên sau tải lại | Đã kiểm tra qua HTTP thật và Chrome tự động |
| Đăng xuất không đọc được tài khoản cũ | Cache cá nhân được bỏ, `/me` trả 401, route riêng yêu cầu đăng nhập |
| Hợp đồng dùng chung | `contracts/openapi.yaml`, `web/src/api/schema.d.ts` |
| CI cho cả hai ứng dụng | `.github/workflows/ci.yml`, có dịch vụ PostgreSQL và browser tests |

## Kiểm thử trên máy phát triển

- **8 kiểm thử backend qua HTTP thật trên H2**, không lỗi. Bao gồm CSRF, chuẩn hóa email, email trùng, dữ liệu sai, session JDBC, logout, version cũ, hai tài khoản độc lập và quyền ba vai trò.
- **5 kiểm thử React/API client**, không lỗi. Bao gồm kiểm tra input, giữ email khi đăng nhập lỗi, gửi CSRF và xử lý mất phiên.
- **4 kiểm thử Playwright**, không lỗi. Chạy hai kịch bản ở desktop và viewport điện thoại Chromium. Luồng đầy đủ gồm đăng ký, onboarding, mở/đóng hộp thoại bằng Escape, tải lại, cập nhật và lưu hồ sơ, đăng xuất, đăng nhập quay lại đúng trang.
- Frontend đã qua TypeScript và Vite production build. Backend đóng gói được thành JAR.
- Đã xem trực tiếp trang đăng nhập và dashboard của ứng dụng React đang kết nối Spring.

Ảnh do bộ kiểm thử tạo được lưu dưới `web/test-results/screenshots/`. Kiểm thử tạo tài khoản có email `.test` trong cơ sở dữ liệu phát triển.

## Phần chưa được chạy tại máy này

Máy chưa có Docker/PostgreSQL, nên **8 kiểm thử PostgreSQL được bỏ qua** khi không đặt `POSTGRES_TEST_URL`. Workflow có cấu hình chạy lại toàn bộ luồng trên PostgreSQL 18 riêng. Chưa chạy workflow trên GitHub và chưa triển khai production.

Môi trường mặc định dùng H2 dạng tệp trên đĩa để có thể chạy thử ngay. Cấu hình PostgreSQL và cookie Secure khi chạy production đã có sẵn. Nên kiểm tra bộ PostgreSQL trước lần triển khai thật.

## Phạm vi giao diện

Những ảnh bài học trên trang Hôm nay dùng lại tài nguyên từ bản thiết kế người dùng đã duyệt. Đây là bản xem trước của thư viện. Bài học, ghi thời gian luyện tập, biểu đồ hoạt động thật và kết quả học thuộc các chặng tiếp theo. Giai đoạn 1 chỉ sử dụng dữ liệu thực đối với tài khoản và tùy chọn cá nhân.

Các tệp mẫu thiết kế `.fig` và HTML trước đây được giữ nguyên. Ứng dụng mới chạy tại cổng 5173.
