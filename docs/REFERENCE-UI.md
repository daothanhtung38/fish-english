# Giao diện theo ảnh tham chiếu và cấu trúc models

Đã cập nhật trực tiếp trong dự án `D:\luma`. Giữ logo mặt ếch Study đã chọn, màu xanh lá, font Be Vietnam Pro và dữ liệu giai đoạn 1–2. Tham chiếu hai ảnh trang Hôm nay và Nghe chép do người dùng cung cấp.

## Giao diện

- Khung web phủ chiều ngang, sidebar 254px trên desktop và vùng nội dung tối đa 1420px gồm padding, căn theo bố cục ảnh. Trên điện thoại sidebar mở bằng nút menu.
- Dashboard có lời chào/ngày theo múi giờ tài khoản, banner gọn cao khoảng 228px, bảng tuần học, bốn thẻ gợi ý và hàng truy cập nhanh. Số liệu luyện tập tiếp tục hiển thị trạng thái chưa ghi nhận cho đến khi triển khai tính năng lưu tiến độ.
- Thẻ học liệu có ảnh tỉ lệ 2:1, CEFR, thời lượng thật, tên bài, chủ đề, trạng thái Plus và nút lưu bài. Không đổi thời lượng các đoạn audio mẫu để khớp số liệu trong bản thiết kế.
- Thư viện `/topics`, `/dictation`, `/shadowing` dùng thanh tìm kiếm, chọn trình độ, chọn thời lượng và nút mở bộ lọc. Bộ lọc nâng cao có chủ đề, quyền học, thẻ và chế độ hỗ trợ. URL giữ trạng thái tìm kiếm/lọc/phân trang.
- Các nút chọn nhanh gồm Tất cả, Mới bắt đầu (A1), Dưới 5 phút, Thi IELTS, Thi TOEIC và Đã lưu. IELTS/TOEIC tìm theo từ khóa trong nội dung đã xuất bản, hiện có thể chưa có bài tương ứng.
- Tạo bài từ video mở biểu mẫu biên tập với nguồn video được chọn sẵn. Thao tác này dành cho EDITOR/ADMIN. Nhập URL và phụ đề thủ công theo chức năng giai đoạn 2.
- Trang biên tập tải thành các phần JavaScript riêng để giảm lượng mã cần tải ban đầu.

Các thẻ dùng học liệu thật trong catalog. Số thẻ tùy thuộc dữ liệu và chế độ hỗ trợ, không thêm bài giả chỉ để lấp đầy lưới của ảnh mẫu. Giao diện tự đổi từ 4 cột xuống 2 và 1 cột theo kích thước màn hình.

## Lưu bài trên thiết bị

Nút đánh dấu lưu tối đa 50 ID bài học trong localStorage, khóa riêng theo ID tài khoản. Danh sách còn sau khi tải lại trên cùng trình duyệt, có thể bỏ lưu, xem qua nút Đã lưu và kết hợp với các bộ lọc khác. Danh sách chưa đồng bộ giữa các thiết bị. Khi trình duyệt chặn lưu trữ hoặc vượt giới hạn, thẻ hiện thông báo.

Backend nhận `ids` gồm tối đa 50 UUID phân cách bằng dấu phẩy. Đây là điều kiện lựa chọn danh sách, mọi truy vấn vẫn áp dụng trạng thái xuất bản, lưu trữ và quyền Plus. Bộ lọc `duration` nhận `under-5` (<300000ms), `5-10` (300000 đến dưới 600000ms) và `over-10` (từ 600000ms). Không thay đổi dữ liệu hay quyền của bài khi đánh dấu.

## Models

```text
backend/src/main/java/vn/luma/models/
├── configuration/DemoProperties.java
├── dtos/
│   ├── IdentityModels.java
│   └── CatalogModels.java
├── entities/
│   ├── Learner.java
│   ├── Identity.java
│   └── Preference.java
├── global/
│   ├── Page.java
│   └── ApiErrorResponse.java
└── security/AccountRole.java
```

Entity giữ nguyên tên bảng và trường, không cần migration mới cho việc chuyển package. Đã cập nhật controller, service, repository, mapper, seed và test tới các package mới. Cấu hình Spring Security tiếp tục nằm trong `configs`; `models/security` chứa kiểu dữ liệu vai trò, `models/configuration` chứa model cấu hình.

## Kiểm tra

```powershell
# Tại D:\luma
./scripts/backend.ps1 -Task test -Offline

# Tại D:\luma\web, backend local đang chạy
npm test
npm run build
npm run format:check
npm run test:e2e
```

Playwright kiểm tra bố cục tại desktop 1919px, điện thoại 390px, thêm kiểm tra tràn ngang ở 375px và màn hình ngang, cùng chế độ giảm chuyển động. Bộ kiểm thử có luồng lưu/bỏ lưu/tải lại, lọc thời lượng, khóa Plus, tạo/xuất bản bài, đăng ký và lưu mục tiêu học. Đây là kiểm tra bằng Chromium, chưa xác minh trên thiết bị iOS thật. PostgreSQL cần cấu hình database test riêng, bộ kiểm thử được bỏ qua khi chưa có cấu hình.

Kết quả tại máy phát triển ngày 30/12/2026: 21 kiểm thử backend H2, 5 kiểm thử React và 16 kiểm thử trình duyệt đều đạt. Frontend build thành công, backend được đóng gói và đang chạy trên dữ liệu local hiện có. Hai ảnh desktop được lưu trong `docs/previews` để đối chiếu.
