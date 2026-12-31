# Fish English · Giai đoạn 1–9

Dự án Java và React tại `D:\luma`. Hướng dẫn theo từng giai đoạn gồm [tài khoản](docs/PHASE-1.md), [thư viện và biên tập](docs/PHASE-2.md), [nghe chép](docs/PHASE-3.md), [học tiếp, tiến bộ và Shadowing](docs/PHASE-4.md), [từ điển, sổ tay và ôn tập](docs/PHASE-5.md), [bản chạy thử](docs/PHASE-6.md), [ngữ pháp, đọc và xuất bản](docs/PHASE-7.md), [luyện viết, chấm thử bản ghi và nhập bài](docs/PHASE-8.md) và [thi thử TOEIC, IELTS](docs/PHASE-9.md).

## Đã triển khai

- Thi thử TOEIC và IELTS, chọn phần, tự lưu theo câu, đồng hồ máy chủ, chấm điểm, xem lời giải và biên tập phiên bản đề.

- Luyện viết bốn dạng, tự lưu phiên bản, chấm thử bản ghi có đồng ý, nhập và sửa phụ đề. Hàng đợi có giới hạn lượt, thử lại và hoàn lượt.

- Giáo trình A1–C2, chấm bài theo mã, truyện song ngữ, podcast liên tục, lưu dấu trang theo ấn bản, phụ đề riêng và quản lý kênh.
- Blog công khai và bài thành viên, tác giả, FAQ, duyệt bài, hẹn lịch, xem trước và nhật ký sửa đổi.

- Đăng ký bằng email, chuẩn hóa email và mã hóa mật khẩu bằng Spring PasswordEncoder.
- Đăng nhập, giữ phiên bằng Spring Session JDBC, tải lại trang và đăng xuất.
- Token CSRF cho các thao tác ghi, đổi session ID khi đăng nhập, cookie HttpOnly và SameSite=Lax. Profile production bật Secure.
- Vai trò LEARNER, EDITOR, ADMIN được kiểm tra trên backend. Người đăng ký không thể tự cấp quyền.
- `GET /me`, `PATCH /me/preferences` với optimistic locking theo `version`.
- Chọn mục tiêu, trình độ, phút học mỗi ngày và lưu vào cơ sở dữ liệu. Tên, múi giờ và ngôn ngữ ưu tiên có thể thay đổi trong Cài đặt.
- Trang giới thiệu, đăng nhập, đăng ký, onboarding hai bước, dashboard, hồ sơ, cài đặt, trạng thái lỗi và điều hướng khách về đăng nhập rồi quay lại trang yêu cầu.
- OpenAPI và kiểu TypeScript sinh từ hợp đồng. Kiểm thử Java, React và Playwright. Cấu hình CI có PostgreSQL thật.
- React dùng TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form và Zod. Các thành phần Luma dùng CSS tokens để giữ kích thước và màu sắc của thiết kế.

- Thư viện thật với tìm kiếm, chủ đề, CEFR, chế độ học, thẻ, miễn phí/Plus, sắp xếp, phân trang và bộ lọc trên URL.
- Chi tiết học liệu, audio/video, phụ đề có mốc, bật/tắt bản dịch và xử lý nguồn nghe lỗi.
- Quản lý học liệu theo quyền EDITOR/ADMIN, tạo danh mục, nhập biểu mẫu hoặc JSON, lưu nháp, xem trước, xuất bản, tạo bản sửa, lưu trữ/khôi phục.
- Phiên bản đã đăng giữ nguyên. Kiểm tra thời gian, bản dịch, nguồn và quyền sử dụng trước khi xuất bản. Phát hiện xung đột version.
- 7 bài mẫu có audio thật và phụ đề tự biên soạn, cùng 2 bản nháp dùng kiểm tra thiếu bản dịch/nguồn lỗi. Profile local nạp dữ liệu mẫu theo slug và giữ các chỉnh sửa đã lưu.

- Phòng nghe chép chấm theo từ, lưu điểm lần đầu, điểm tốt nhất, gợi ý và phiên bản bài đã mở.
- Trang chủ lấy bài dở từ tài khoản. Trang Tiến bộ có biểu đồ 7 ngày và lịch 12 tuần. Lịch sử và ghi chú riêng hỗ trợ tìm kiếm.
- Shadowing dùng chung trình phát theo câu. Bản thu chỉ nằm trong bộ nhớ tab và được giải phóng khi rời phòng.

- Tra từ trong bài, lưu theo nghĩa và xem lại nhiều câu gốc trong sổ tay. Tạo bộ riêng hoặc chia sẻ các nghĩa công khai với cộng đồng.
- Trang chủ hiển thị thẻ đến hạn. Flashcard có ba mức đánh giá, đồng bộ lịch giữa các thiết bị và hỗ trợ ôn trên điện thoại.

- Lộ trình cá nhân, hướng dẫn lần đầu, xác minh email, khôi phục mật khẩu, thu hồi phiên và giới hạn tần suất.
- Góp ý, báo lỗi, thống kê hoàn thành bài, staging HTTPS cục bộ và thử phục hồi. Xem [hộp thư thử và hướng dẫn vận hành](docs/PHASE-6.md).

Các màn minh họa ngoài phạm vi sáu giai đoạn và thẻ có nhãn Mẫu dùng dữ liệu cục bộ.

## Chạy bằng Docker Desktop

Nhấp đúp **Start-LumaDocker.cmd** để build và chạy React, Java và PostgreSQL. Website tại http://127.0.0.1:5173. Xem [hướng dẫn Docker](docs/DOCKER.md) để bật/tắt và xem dữ liệu.

## Chạy ngay trên máy hiện tại

Tại thư mục `luma`, mở PowerShell và chạy:

```powershell
./Start-Luma.ps1
```

- Giao diện tại http://127.0.0.1:5173
- Backend tại http://127.0.0.1:8080
- Kiểm tra backend tại http://127.0.0.1:8080/actuator/health

Script dùng JDK 25 portable tại `.tools/java` trên máy này, Maven Wrapper và các thư viện đã tải. Lần đầu ở máy khác cần đặt `JAVA_HOME` tới JDK 25, cài Node.js 24 và cho phép tải dependencies. Tệp trong `.tools` được bỏ khỏi Git.

Sau khi đã tải đủ dependencies, có thể dùng `./Start-Luma.ps1 -Offline` để Maven chạy hoàn toàn từ bộ nhớ đệm. Script đóng gói và kiểm thử backend trước khi mở hai tiến trình nền.

Môi trường `local` mặc định dùng **H2 lưu trên đĩa**, tại `backend/.data/luma-dev-v1.mv.db`, để khởi động được khi máy chưa có Docker/PostgreSQL. Flyway và Hibernate validate vẫn chạy như môi trường PostgreSQL. Không xóa `.data` nếu muốn giữ tài khoản đã tạo.

Tài khoản phát triển do profile `local` tạo:

| Email | Mật khẩu mặc định | Vai trò |
|---|---|---|
| demo@luma.local | LumaDemo!2026 | LEARNER |
| editor@luma.local | LumaDemo!2026 | EDITOR |
| admin@luma.local | LumaDemo!2026 | ADMIN |

Có thể đặt biến `LUMA_DEMO_PASSWORD` **trước lần khởi tạo cơ sở dữ liệu đầu tiên** để đổi mật khẩu mẫu. Profile postgres và production không tạo các tài khoản này. Dữ liệu thử nghiệm dùng miền `.test` riêng.

Dừng các tiến trình do script tạo:

```powershell
./Stop-Luma.ps1
```

Nhật ký nằm trong `.run/backend.log` và `.run/frontend.log`. Nếu cổng 8080 hoặc 5173 đã có ứng dụng dùng, script dừng và báo lỗi để tránh đóng nhầm ứng dụng.

## Phát triển từng phần

```powershell
# Cửa sổ 1, tại luma
./scripts/backend.ps1

# Cửa sổ 2, tại luma/web
npm ci
npm run dev
```

Vite chuyển `/api` và `/media` sang Spring qua proxy. Trình duyệt dùng cùng origin tại cổng 5173, không cần nới CORS. Khi thay đổi Java cần khởi động lại backend. Vite tự cập nhật phần React.

## Dùng PostgreSQL 18

Yêu cầu Docker Compose trên máy. `.env.example` dành cho phát triển cục bộ. Đặt mật khẩu riêng trước khi triển khai.

```powershell
Copy-Item .env.example .env
docker compose up -d db

$env:SPRING_PROFILES_ACTIVE = 'postgres'
$env:POSTGRES_USER = 'luma'
# Dùng đúng mật khẩu đã cấu hình trong .env
$env:POSTGRES_PASSWORD = 'mat-khau-ban-da-chon'
./scripts/backend.ps1
```

Ứng dụng mặc định kết nối `jdbc:postgresql://localhost:5432/luma`. Có thể thay bằng `DATABASE_URL` dạng JDBC. Cơ sở dữ liệu này tách biệt với H2 local. Profile `production` tự kích hoạt cấu hình PostgreSQL và yêu cầu mật khẩu qua biến môi trường.

## Kiểm thử

```powershell
# Tại luma, backend test qua HTTP thật và cơ sở dữ liệu H2 mới
./scripts/backend.ps1 -Task test

# Tại luma/web
npm test
npm run api:generate
npm run build

# Khởi động backend trước. Playwright tự khởi động Vite nếu cần.
npm run test:e2e
```

Playwright trên Windows dùng Chrome đã cài, kiểm tra tài khoản, thư viện, bộ lọc/URL, âm thanh thật, khóa Plus và toàn bộ luồng biên tập. Backend browser test cần chạy profile local có tài khoản demo và dữ liệu mẫu. Bài `browser-...` do kiểm thử tạo được lưu trữ sau khi kiểm tra. Hai cấu hình là desktop và viewport điện thoại, đều chạy Chromium. Đây chưa phải kiểm thử trên thiết bị iOS thật.

Để chạy cùng bộ kiểm thử backend trên PostgreSQL riêng:

```powershell
$env:POSTGRES_TEST_URL = 'jdbc:postgresql://localhost:5432/luma_test'
$env:POSTGRES_TEST_USER = 'luma'
$env:POSTGRES_TEST_PASSWORD = 'mat-khau-cua-db-test'
./scripts/backend.ps1 -Task test
```

Cần tạo database `luma_test` trước. Khi thiếu `POSTGRES_TEST_URL`, `PostgresApiFlowTests` và `PostgresCatalogApiTests` được đánh dấu bỏ qua. `.github/workflows/ci.yml` tạo PostgreSQL riêng và chạy các bộ kiểm thử. Kiểm thử H2 không thay thế xác minh dialect PostgreSQL.

## Hợp đồng API

Xem `contracts/openapi.yaml`. Sau khi thay hợp đồng, chạy `npm run api:generate` trong `web`. React lấy kiểu tài khoản và catalog từ `src/api/schema.d.ts`. API thư viện/biên tập được mô tả thêm trong [docs/PHASE-2.md](docs/PHASE-2.md).

| Phương thức | Đường dẫn dưới `/api/v1` | Mục đích |
|---|---|---|
| GET | /auth/csrf | Token chống CSRF |
| POST | /auth/register | Tạo LEARNER, chưa đăng nhập |
| POST | /auth/login | Form URL-encoded, trường email/password |
| POST | /auth/logout | Xóa phiên, HTTP 204 |
| GET | /me | Hồ sơ của chủ phiên |
| PATCH | /me/preferences | Cập nhật trường được gửi lên, bắt buộc version |
| GET | /editor/status | EDITOR hoặc ADMIN |
| GET | /admin/status | Chỉ ADMIN |

Sau đăng nhập/đăng xuất, client bỏ token CSRF cũ và lấy token mới trước lần ghi kế tiếp. Mọi danh tính được lấy từ session. Thay đổi cài đặt không nhận `userId`. Mã 409 yêu cầu tải lại hồ sơ trước khi lưu tiếp.

## Cấu trúc

```text
luma/
  backend/src/main/java/vn/luma/
    controllers/   # HTTP API tài khoản, học liệu và media
    exceptions/    # Exception và xử lý lỗi API tập trung
    mapper/        # Chuyển entity/ResultSet thành DTO
    models/
      configuration/ # Model cấu hình ứng dụng
      dtos/          # Request/response DTO
      entities/      # Entity JPA
      global/        # Phân trang và lỗi dùng chung
      security/      # Vai trò bảo mật
    operations/    # Tác vụ khởi tạo dữ liệu local
    redis/         # Package chuẩn bị tích hợp Redis
    repositories/  # Spring Data JPA và SQL catalog qua JdbcTemplate
    services/      # Nghiệp vụ và transaction
    configs/       # Spring Security và cấu hình ứng dụng
    LumaApplication.java
  backend/src/main/resources/db/migration/
  backend/src/test/   # HTTP integration trên H2/PostgreSQL
  web/src/
    app/           # Router, route yêu cầu đăng nhập
    api/           # CSRF client và kiểu sinh từ OpenAPI
    features/      # Auth, Dashboard, Goals, Settings, Landing, catalog
    shared/        # Brand, AppShell
  web/e2e/
  contracts/
  scripts/
  compose.yaml
```

## CI và triển khai

Chi tiết cách phân lớp backend và trách nhiệm từng thư mục xem [docs/BACKEND-STRUCTURE.md](docs/BACKEND-STRUCTURE.md).

Giao diện dashboard và thư viện đã chỉnh theo ảnh tham chiếu, có bộ lọc thời lượng và lưu bài trên thiết bị theo tài khoản. Xem [docs/REFERENCE-UI.md](docs/REFERENCE-UI.md) để biết phạm vi, cách dùng và kết quả kiểm tra.

Đẩy **nội dung thư mục luma** làm gốc repository để workflow `.github/workflows/ci.yml` chạy đúng. Workflow chạy Java 25, Node 24, PostgreSQL 18, kiểm thử backend, kiểm thử React, build và luồng trình duyệt. Workflow chưa được chạy trên GitHub trong lần tạo dự án này.

Frontend production là `web/dist`. Backend là `backend/target/luma-api-0.0.1-SNAPSHOT.jar`. Reverse proxy cùng tên miền cần phục vụ React, chuyển `/api` và `/media` sang Spring và fallback đường dẫn frontend về index.html. Giữ kiểm tra quyền tệp media tại Spring. Chạy Java với `SPRING_PROFILES_ACTIVE=production`, cấu hình PostgreSQL và HTTPS trước reverse proxy. Cookie Secure của profile này chỉ được gửi qua HTTPS.

Quy tắc đồng bộ tiến độ và kiểm thử nhiều thiết bị nằm trong [hướng dẫn giai đoạn 4](docs/PHASE-4.md).
