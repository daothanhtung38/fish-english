# Giai đoạn 7 · Ngữ pháp, đọc và xuất bản

Mở [IntelliJ](http://127.0.0.1:5174/grammar) hoặc [Docker](http://127.0.0.1:5173/grammar). Hai bản có cơ sở dữ liệu riêng. Nếu chạy song song, dùng hai hồ sơ trình duyệt để tránh lẫn cookie đăng nhập. Các đường dẫn dưới đây dùng cùng một tên miền với bản đang chạy.

## Thử các màn hình

| Khung lộ trình | Đường dẫn | Thao tác |
| --- | --- | --- |
| 032–034 | `/grammar`, `/grammar/subject-pronouns`, `/grammar/subject-pronouns/practice` | Lọc CEFR và mục tiêu, đọc ví dụ, thực hành và xem lời giải. |
| 035, 037, 135 | `/stories`, `/stories/the-hidden-path` | Chọn ấn bản, ẩn bản dịch, đổi tốc độ, nghe theo đoạn hoặc chỉ đọc. Dùng chung trình đọc trên điện thoại. |
| 036, 038–039 | `/podcasts`, `/podcasts/pause`, `/shorts` | Nhấn Phát để bắt đầu nghe. Chế độ liên tục chuyển tới tập tiếp theo khi kết thúc. |
| 040 | `/reading` | Đọc bài về thư viện, làm câu hỏi đọc hiểu. Có thể mở bài tập ở từng truyện hoặc podcast. |
| 017–018 | `/community-lessons/channels`, `/community-lessons/channels/everyday` | Chọn kênh, lọc bài, mở liên kết YouTube nếu có. |
| 021–022 | `/community-lessons/mine`, `/my-lessons/coffee-with-a-friend/edit` | Mở lịch sử từng ấn bản hoặc tạo bản phụ đề riêng từ bài thư viện. Sửa thời điểm tính bằng mili giây và hai dòng Anh – Việt. |
| 112–114 | `/blog/blog`, `/blog/category`, `/blog/luyen-nghe` | Đọc công khai, lọc theo chủ đề, xem bài cùng tác giả. Bài Ghi nhớ từ theo ngữ cảnh yêu cầu đăng nhập. |
| 115–117 | `/about-us`, `/authors`, `/about-us/advisors` | Xem FAQ, nhóm biên tập và cố vấn. |

## Quy trình biên tập

Mở `/editor/articles` bằng tài khoản EDITOR hoặc ADMIN. Trong môi trường phát triển có thể dùng tài khoản mẫu `editor@luma.local` với mật khẩu demo đã cấu hình. Hai vai trò này có thể soạn, gửi duyệt, duyệt hoặc trả lại, xem trước, hẹn giờ và gỡ. Chưa bắt buộc tác giả và người duyệt là hai tài khoản khác nhau.

1. Nhập tiêu đề, đường dẫn ngắn, chuyên mục, nhóm tác giả, người đọc và nội dung văn bản thuần. Đường dẫn dùng chữ thường không dấu, số và gạch nối. Lưu bản nháp rồi gửi duyệt.
2. Chọn đúng phiên bản ở danh sách. Duyệt bài để mở phần lên lịch. Có thể tạo bản sửa mới, bản đã phát hành vẫn giữ nguyên.
3. Chọn thời gian theo múi giờ trình duyệt hoặc để trống để đăng ngay. Backend dùng thời điểm đã chuyển sang UTC. Mỗi lần tải trang, máy chủ chọn phiên bản đã tới giờ đăng. Gỡ bản đang hiển thị sẽ ẩn bài. Hủy lịch trước giờ đăng vẫn giữ bản cũ.
4. Mở Nhật ký sửa đổi để xem 100 thao tác gần nhất. Mở Quản lý kênh YouTube để đặt tên, mô tả và tên người dùng dạng `@tenkenh` cho kênh. Đây là liên kết do biên tập viên nhập, không đồng bộ hoặc tải video từ YouTube.
5. Gỡ ấn bản sẽ ẩn nó khỏi danh mục. Người đã có dấu trang mở lại được từ Bài của tôi. Cơ sở dữ liệu giữ nguyên các đoạn và mốc nghe. Có thể thử với bản 1 của The hidden path trên cơ sở dữ liệu thử.

## Lưu trữ và kiểm thử

- Flyway V10–V12 tạo bảng, nạp học liệu ban đầu và thêm cấu hình kênh. Nội dung gồm 6 bài ngữ pháp A1–C2, 19 câu ngữ pháp, 3 truyện, 3 podcast, 1 câu đọc hiểu cho từng ấn bản và 4 bài viết. Các tác phẩm dùng tiếng Anh với bản dịch tiếng Việt. Sáu tệp WAV trong `backend/src/main/resources/reading` dùng giọng máy Windows tiếng Anh, được phân đoạn theo thời gian thực của tệp. Thêm tác phẩm, ấn bản và giáo trình mới bằng dữ liệu backend.
- `POST /api/v1/exercises/{id}/check` nhận chuỗi mã lựa chọn, danh sách mã theo thứ tự phân cách bằng dấu phẩy hoặc từ điền. Mỗi lần gửi có UUID riêng. Khi gửi lại cùng yêu cầu, dùng lại UUID. Chấm trên server, chỉ tính một lần cho mỗi câu đã đúng.
- `PUT /api/v1/bookmarks/{editionId}` nhận `paragraphId`, `positionMs`, `version` (0 khi tạo). Dấu trang lưu theo tài khoản và ấn bản. Bản cũ trả 409 nếu ghi sau thiết bị khác. Khi nghe, trình duyệt lưu định kỳ và lúc tạm dừng, ẩn trang hoặc rời phòng. Chế độ dịch và chỉ đọc lưu trên thiết bị theo tài khoản.
- Docker dùng Nginx SSI để đưa nội dung công khai của blog vào HTML trước khi JavaScript khởi chạy. Bản Vite phát triển dùng React. API khách chỉ trả thông tin giới thiệu của bài thành viên. Nội dung hẹn giờ được lọc theo thời điểm của cơ sở dữ liệu.
- Hợp đồng ở `contracts/openapi.yaml`. Sau khi sửa chạy `npm run api:generate` trong web. Kiểm tra với `mvnw.cmd verify` trong backend, `npm run build`, `npm test` và `npm run test:e2e -- learning.spec.ts` trong web. Cấu hình PostgreSQL thử nghiệm dùng các biến POSTGRES_TEST_URL, POSTGRES_TEST_USER và POSTGRES_TEST_PASSWORD.
