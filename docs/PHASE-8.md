# Giai đoạn 8 · Luyện viết, chấm thử bản ghi và nhập bài

Mở [IntelliJ](http://127.0.0.1:5174/writing) hoặc [Docker](http://127.0.0.1:5173/writing). Mỗi môi trường có dữ liệu riêng. Nếu dùng cả hai cùng lúc, mở hai hồ sơ trình duyệt để tránh trùng cookie.

## Các màn hình

| Khung | Đường dẫn | Cách sử dụng |
| --- | --- | --- |
| 041–044 | `/writing`, `/writing/paragraph`, `/writing/email`, `/writing/ielts` | Lọc đề theo trình độ và chủ đề hoặc chọn ngẫu nhiên. Có 9 đề ban đầu. |
| 045–048, 131 | `/writing/translate`, `/writing/paragraph/practice`, `/writing/email/practice`, `/writing/ielts/practice` | Tham số `prompt` chọn đề. Xem yêu cầu, hai mức gợi ý, số từ và lịch sử phiên bản. |
| 049 | `/writing/custom` | Tạo đề của riêng bạn và đặt số từ mục tiêu. |
| 050, 132 | `/writing/result?job=…` | Đọc bản đã gửi. Chọn **Làm lại** để đối chiếu góp ý với bản nháp mới nhất, kể cả khi đã sửa sau lúc nộp. |
| 015, 128 | `/shadowing`, `/lessons/shadowing/coffee` | Ghi và nghe trên máy. Muốn nhận góp ý thử nghiệm, tích đồng ý và chọn **Chấm thử bản ghi**. Có thể xóa riêng bản máy chủ và bản trong tab. |
| 010, 011 | `/topics?dialog=import`, `/imports`, `/topics?dialog=processing&job=…`, `/imports/{id}` | Chọn nguồn, xem trước phụ đề, chỉnh mốc theo mili giây rồi đăng. Các bài đã nhập nằm ở **Bài của tôi → Bài đã nhập**. |
| Theo dõi | `/jobs` | Danh sách 100 tác vụ gần nhất, lượt trong ngày, trạng thái xử lý và hủy tác vụ chưa kết thúc. |
| Biên tập | `/editor/calibration` | EDITOR hoặc ADMIN nhập điểm đối chiếu từng mẫu. Chỉ công bố kết quả nếu chênh lệch từng mẫu tối đa 10/100. |

## Giới hạn của bản thử nghiệm

- `PracticeAdapter` chạy trong Java, không cần khóa API. Phần viết kiểm tra độ dài, mẫu cấu trúc và dấu câu. Bản ghi chỉ đo thời lượng tương đối và âm lượng RMS. Chưa nhận diện âm vị, chấm nội dung ngữ nghĩa hay quy đổi điểm thi.
- Mỗi bộ tiêu chí có hai mẫu kỹ thuật để thử luồng duyệt. Cần bổ sung bộ mẫu chuẩn và có đánh giá của biên tập viên trước khi dùng điểm cho người học thực tế. Mỗi lần đổi thuật toán cần đổi phiên bản bộ chấm. Điểm và chỉ số bị ẩn cho đến khi cặp phiên bản được duyệt. Phản hồi vẫn xem được. Điểm 0 là kết quả hợp lệ.
- Bài miễn phí trong thư viện được ghim theo phiên bản nguồn và chỉ dùng riêng tư. Video YouTube cần liên kết hợp lệ, lời thoại người học có quyền sử dụng và xác nhận phạm vi đăng. Mỗi dòng là một câu, có thể thêm bản dịch sau dấu `|`. Mốc ban đầu ước tính theo số từ. Hệ thống không tải video hay trích lời tự động. Chỉ bài cộng đồng đã đăng mới hiển thị với tài khoản khác trong mục nhập bài.
- Bản ghi máy chủ là WAV PCM16 mono 16 kHz từ 0,25 đến 60 giây, tối đa 20 bản đang lưu mỗi tài khoản. Dữ liệu âm thanh hết quyền truy cập sau một giờ, tác vụ dọn dẹp xóa dữ liệu hết hạn mỗi 30 giây. Xóa thủ công hủy tác vụ chưa xong. Lịch sử xử lý và nhận xét tách riêng khỏi âm thanh. Cần quản lý thời hạn bản sao lưu độc lập ở môi trường thật.

## Giao tiếp giữa React và Java

[OpenAPI](../contracts/openapi.yaml) mô tả các API dưới `/api/v1`. Các yêu cầu ghi dùng cookie phiên và CSRF. Flyway chạy tự động hai migration V13 và V14. Không cần tạo lại cơ sở dữ liệu.

- `GET /writing/prompts` hỗ trợ mode, sourceLocale, level, topic, taskType và band. Đáp án nội bộ không nằm trong phản hồi. `POST /writing/prompts` tạo đề riêng.
- `GET /drafts/{promptId}` trả các bản theo thứ tự mới nhất. `PUT` kiểm tra baseRevision, trả 409 khi có sửa đồng thời. React tự lưu sau 750 ms, giữ nội dung chưa đồng bộ trên thiết bị và cho chọn bản cần giữ khi có xung đột.
- `POST /writing/submissions` chốt nội dung, phiên bản, danh sách gợi ý và bài gốc. `POST /sessions/{id}/recordings` kiểm tra đồng ý, chủ phiên, câu, thời lượng và định dạng WAV. `POST /sessions/{id}/speech` nhận mã bản ghi. `DELETE /recordings/{id}` xóa âm thanh của chính người học.
- `POST /imports` nhận nguồn, xác nhận, phạm vi và lời thoại. `GET /imports/{id}` trả dữ liệu sau khi hoàn thành. `PUT /imports/{id}/publish` kiểm tra chủ bài, phiên bản và tối đa 300 câu theo thời gian tăng dần.
- Ba luồng yêu cầu xử lý trả HTTP 202 với jobId và remaining. Gửi lại cùng clientKey và nội dung trả đúng tác vụ trước đó. Đổi nội dung với cùng khóa trả 409. Lượt được giữ theo tài khoản và ngày tại Asia/Ho_Chi_Minh. Hết lượt trả 429. Tự lưu và luyện cục bộ vẫn hoạt động.
- `GET /jobs/{id}` trả trạng thái, giai đoạn, lỗi và kết quả. React dừng thăm dò khi SUCCEEDED, FAILED hoặc CANCELLED. `POST /jobs/{id}/cancel` hủy nếu đang chờ hoặc xử lý. Thất bại cuối cùng và hủy đều trả lượt. Lỗi tạm thời thử lại sau 2 và 4 giây, tổng cộng tối đa 3 lần. Kết quả muộn không ghi đè lần xử lý mới.
- Có thể đổi mặc định qua `luma.assessment.daily-limit` (20), `luma.assessment.timeout-seconds` (15) và `luma.assessment.poll-ms` (500). Adapter nhập phụ đề tách riêng với bộ chấm.

## Kiểm tra hồi quy

Chạy Maven `verify` trong backend, cấu hình POSTGRES_TEST_URL, POSTGRES_TEST_USER và POSTGRES_TEST_PASSWORD trỏ đến cơ sở dữ liệu kiểm thử riêng để chạy thêm bộ PostgreSQL. Trong web chạy `npm run api:generate`, `npm run build`, `npm test`, `npm run format:check`. Khi Docker đang chạy trên cổng 5173, dùng `npm run test:e2e -- e2e/assessment.spec.ts` để kiểm tra Chrome trên máy tính và mô phỏng điện thoại. Các ca chấm bản ghi dùng tín hiệu âm thanh tổng hợp trong trình duyệt.
