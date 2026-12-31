# Giai đoạn 4 · Học tiếp và luyện nhại

## Dùng thử

Mở [Docker](http://127.0.0.1:5173/dashboard) hoặc [IntelliJ](http://127.0.0.1:5174/dashboard). Docker dùng PostgreSQL, IntelliJ dùng H2 cục bộ. Khi thử hai thiết bị, dùng cùng môi trường và cùng tài khoản.

1. Mở **Nghe chép → Lunch plan**, nghe và nộp câu đầu, lưu một ghi chú. Làm lại câu đó. Tiến độ vẫn là 1/2.
2. Đóng tab và đăng nhập ở một cửa sổ riêng tư. Vào **Trang chủ → Tiếp tục học** để mở câu thứ hai.
3. Mở **Shadowing → Coffee with a friend**. Bấm **Nghe mẫu**, **Ghi âm**, **Dừng ghi**, rồi **Bản của tôi** để tự so sánh. Khi chuyển câu, bản ghi còn trong phòng học. Tải lại trang hoặc rời phòng sẽ xóa các bản ghi. Mỗi lần thu giới hạn 60 giây.
4. Có thể từ chối micro và tiếp tục nghe. Trường hợp thiếu thiết bị hoặc im lặng có hướng dẫn thử lại. Bấm **Hoàn thành câu** để xác nhận đã luyện. Giai đoạn này chưa chấm phát âm tự động.
5. Trong **Cài đặt luyện tập**, chọn tốc độ 0,5×–2×, cách phát và lời thoại Anh – Việt hoặc chỉ tiếng Anh. Cấu hình dùng chung cho hai chế độ của cùng tài khoản.
6. Mở [Tiến bộ](http://127.0.0.1:5173/progress) để xem thời gian học, mục tiêu, chuỗi ngày và XP. Chọn một ô trong lịch 12 tuần để xem số liệu ngày đó. Có thể dùng các phím mũi tên. Đổi múi giờ và mục tiêu tại **Cài đặt**.
7. [Lịch sử](http://127.0.0.1:5173/history) tìm theo tên và lọc theo chế độ. [Ghi chú](http://127.0.0.1:5173/notes) tìm theo tên bài hoặc nội dung. Để xóa, xóa hết nội dung rồi chọn **Xóa ghi chú**.

## Dữ liệu và quy tắc

Flyway V6 giữ lại các phiên nghe chép của V5. Khóa của segment_completion gồm người học, phiên bản bài, chế độ và câu. Lần đầu hoàn thành tính 10 XP, kể cả tự xác nhận Shadowing. Làm lại trong phiên mới có tiến độ riêng và không phát sinh XP trùng. Điểm nghe chép tách riêng khỏi XP. Số câu hoàn thành trước V6 được tính vào XP. Thời lượng trước V6 chưa có dữ liệu đo thực.

Mỗi khoảng hoạt động có UUID, thời điểm bắt đầu và kết thúc UTC. Trình duyệt ghi nhận khi tab hiển thị và đang nghe, thu, nghe lại hoặc gõ câu trả lời, ghi chú. Gửi theo đợt khoảng 10 giây, khi dừng và khi ẩn tab. Phiên bị ngắt mạng hoặc tắt đột ngột có thể mất khoảng chưa gửi. Máy chủ nhận khoảng tối đa 60 giây trong 24 giờ gần đây, gộp phần trùng trước khi tính giây và tách tại nửa đêm địa phương. Khi đổi múi giờ, số liệu được tính lại từ thời điểm gốc. Một ngày có ít nhất một giây hoạt động hoặc một câu mới hoàn thành được tính cho chuỗi. Mốc đạt mục tiêu chỉ ghi một lần trong ngày.

Các bài có nhãn Mẫu ở /practice chỉ là minh họa cục bộ. Từ [giai đoạn 5](PHASE-5.md), danh sách đến hạn hiển thị các thẻ từ vựng cần ôn. Bản ghi âm không được tải lên máy chủ. Để ghi âm hãy dùng localhost, 127.0.0.1 hoặc HTTPS.

## API

Các đường dẫn trong bảng có tiền tố /api/v1. Yêu cầu ghi sử dụng CSRF. Xem [OpenAPI](../contracts/openapi.yaml).

| Phương thức và đường dẫn | Công dụng |
| --- | --- |
| GET /dashboard | Mục tiêu, giây học hôm nay, chuỗi, tổng XP, lịch, bài dở và 10 phiên gần nhất. from và to giới hạn lịch trong 1–366 ngày, mặc định 84 ngày. tz mặc định lấy từ tài khoản. |
| GET /me/history | Các phiên học được phép truy cập của chính người dùng |
| GET /me/notes | Ghi chú riêng theo câu, từ mới đến cũ |
| PUT /segments/{id}/note | Gửi text và version. Version ban đầu bằng 0. Xung đột trả 409. Văn bản trống xóa nội dung. |
| PUT /me/playback | Lưu speed, mode và translation |
| POST /sessions | Chọn dictation hoặc shadowing. resume tìm phiên gần nhất của đúng chế độ. |
| GET /sessions/{id} | Lấy vị trí câu, tiến độ, ghi chú, cài đặt và lời thoại theo chế độ |
| POST /sessions/{id}/activity | Gửi eventId, start, end, độ chính xác mili giây. Thành công trả 204. |
| PUT /sessions/{id}/shadowing/{segment} | Tự xác nhận đã luyện một câu. Trả phiên đã cập nhật, không nhận âm thanh. |

## Kiểm thử

- Trong backend chạy `./mvnw verify`. Bộ kiểm thử PostgreSQL cần cơ sở dữ liệu thử riêng với POSTGRES_TEST_URL, POSTGRES_TEST_USER và POSTGRES_TEST_PASSWORD.
- Trong web chạy `npm run api:generate`, `npm run format:check`, `npm test` và `npm run build`.
- Khi Docker chạy ở cổng 5173, dùng `npm run test:e2e -- --workers=3`. Playwright tạo tài khoản thử, mở phiên trình duyệt độc lập, mô phỏng micro và kiểm tra giải phóng tài nguyên. Các ảnh nằm trong web/test-results/screenshots.
