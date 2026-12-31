# Giai đoạn 9 · Thi thử TOEIC và IELTS

Chọn **Luyện thi** ở thanh bên hoặc mở **Tất cả tính năng** trên điện thoại. Mở [bản IntelliJ](http://127.0.0.1:5174/exams/toeic) hoặc [bản Docker](http://127.0.0.1:5173/exams/toeic). Hai môi trường dùng cơ sở dữ liệu riêng. Nên dùng hai hồ sơ trình duyệt khác nhau khi mở cả hai.

## Thử nhanh

1. Vào **TOEIC → Xem bộ đề → TOEIC Mini → Chọn phần thi**. Thử loa bằng nút phát và giữ cả hai phần.
2. Chọn **Luyện tập** để có thể tạm dừng. Bấm **Bắt đầu làm bài**, nghe thông báo, chọn đáp án và đánh dấu câu muốn xem lại.
3. Đợi **Đã lưu**, thử tải lại trang, tạm dừng rồi tiếp tục. Dùng số câu trên phiếu trả lời để di chuyển. Trên điện thoại, bấm số câu đã trả lời ở giữa hai nút điều hướng để mở phiếu.
4. Sau sáu câu, bấm **Nộp bài** và **Xác nhận nộp**. Đối chiếu điểm Nghe và Đọc, mở từng câu để xem giải thích. Vào lại kho đề để tìm lịch sử.

[Xem cấu hình TOEIC](previews/phase9-config.png) · [Phòng thi điện thoại](previews/phase9-room-mobile.png) · [Kết quả hai kỹ năng](previews/phase9-complete.png)

## Học liệu ban đầu

| Đề tự soạn | Đường dẫn | Phần | Số câu | Thời lượng |
| --- | --- | --- | ---: | ---: |
| TOEIC Test 01 | `/exams/toeic/test-1` | P1, P3, P5, P7 | 52 | 34 phút |
| TOEIC Mini | `/exams/toeic/test-2` | P4, P5 | 6 | 4 phút |
| IELTS Listening 01 | `/exams/ielts/test-1` | S1, S2 | 6 | 6 phút |
| IELTS Reading 01 | `/exams/ielts/test-1/reading` | R1, R2 | 7 | 7 phút |

Đây là các đề luyện rút gọn. Tệp WAV dùng giọng tổng hợp tiếng Anh có sẵn trên Windows. Thư mục `web/public/assets/exam` có 22 đoạn phục vụ câu hỏi và một tệp kiểm tra loa. Sáu ảnh mô tả tranh dùng lại ảnh của dự án. Trình phát cho phép nghe lại. Bản này chưa mô phỏng quy tắc phát duy nhất, chưa có đề thi chính thức hoặc thang quy đổi được duyệt.

## Màn hình và hành vi

| Khung lộ trình | Đường dẫn và thao tác |
| --- | --- |
| 051–054 | `/exams/toeic`, `/exams/ielts` và `/sets/2026` bên dưới mỗi kho. Có số lượt làm, danh sách đề và lịch sử tài khoản. |
| 055–057 | Chọn phần, chế độ, thử âm thanh. P1 và P3 có tổng 45 câu. Bỏ hết sẽ chặn bắt đầu. |
| 058–061, 133 | `/exam/listening?run=…`, `/exam/reading?run=…`. Chuyển phần, đánh dấu, tạm dừng, xác nhận số câu bỏ trống. |
| 062–063, 134 | `/exams/results?run=…` và `/exams/results/review?run=…&q=1`. Xem điểm, đáp án, lời giải và nghe lại ngữ liệu. |
| Biên tập | `/editor/exams` chỉ dành cho EDITOR hoặc ADMIN. Sửa phần, thời lượng, nhóm ngữ liệu, câu hỏi, phương án, khóa và lời giải của đề đã có. Xuất bản tạo phiên bản tiếp theo. |

**Thi thử** chạy liên tục. **Luyện tập** cho phép tạm dừng bằng nút trên phòng thi. Đóng tab không phải thao tác tạm dừng. Khi hết giờ, máy chủ chốt những đáp án nhận được trước hạn, kể cả khi trình duyệt đã đóng. Các câu đang chờ mạng được lưu tạm trong tab theo người học và ID lượt thi. Nếu có xung đột phiên bản, kiểm tra trước khi bấm **Dùng bản máy chủ** vì thao tác này sẽ bỏ những thay đổi chưa gửi của lượt đó trong tab.

## API và dữ liệu

Hai migration Flyway V15 và V16 tạo các bảng và đề mẫu. Định nghĩa giao tiếp tại [OpenAPI](../contracts/openapi.yaml). Các API thuộc `/api/v1`, cần phiên đăng nhập và CSRF khi ghi.

- `GET /exam-sets?family=TOEIC`, `GET /exam-sets/2026?family=IELTS`. Phản hồi chỉ có thông tin kho, đề, phần, số câu và thời lượng.
- `POST /exam-runs` nhận `paperId`, `version`, `parts`, `mode` và UUID `clientKey`. Lượt thi ghim phiên bản đề, phạm vi phần và hạn nộp. `GET /exam-runs` trả tối đa 100 lượt cá nhân. `GET /exam-runs/{id}` cấp dữ liệu học viên, giờ máy chủ và hạn nộp. Câu hỏi được ẩn khi tạm dừng.
- `PUT /exam-runs/{id}/answers/{qid}` lưu `value`, `flagged`, `version`. Phiên bản bắt đầu bằng 0. Không thể ghi câu ngoài phạm vi hay ghi sau thời hạn. Gửi lại cùng thay đổi sau lỗi mạng được nhận diện.
- `POST /exam-runs/{id}/pause` và `/resume` dùng phiên bản lượt thi và UUID `clientKey`. Máy chủ giữ thời gian còn lại. React đếm lùi bằng `performance.now()` và đối chiếu lại khi kết nối.
- `POST /exam-runs/{id}/submit` nhận `clientKey`. Khóa hàng của lượt thi cùng khóa chính trên kết quả bảo đảm nộp một lần kể cả khi gửi đồng thời. Tác vụ nền quét lượt hết hạn mỗi 3 giây. Mọi thao tác trên lượt đều kiểm tra hạn trước khi xử lý.
- `GET /exam-runs/{id}/result` giới hạn theo chủ lượt thi. Đáp án điền bỏ qua hoa thường và khoảng trắng thừa. Mỗi câu đúng được một điểm. Chỉ quy đổi khi làm đủ phần và có bản ghi `exam_score_map` được duyệt đúng đề, phiên bản và điểm thô. Chưa có giao diện duyệt thang điểm.
- `GET` và `PUT /editor/exam-papers/{id}` đọc và xuất bản phiên bản. Dùng đường dẫn tài nguyên có sẵn trong dự án, giữ nguyên tệp cũ khi thay nguồn cho phiên bản mới. Không đưa đáp án vào ngữ liệu, tên tệp hay thư mục public.

## Kiểm thử

- Tại gốc dự án, chạy `.\scripts\backend.ps1 -Task test -Offline` để thử với H2 khi máy đã có Maven cache. Đặt thêm `POSTGRES_TEST_URL`, `POSTGRES_TEST_USER` và `POSTGRES_TEST_PASSWORD` cho cơ sở dữ liệu thử nghiệm trống, riêng biệt để chạy cả PostgreSQL. Trên Windows, nếu driver gửi múi giờ Asia/Saigon thì đặt `JAVA_TOOL_OPTIONS=-Duser.timezone=Asia/Ho_Chi_Minh` cho tiến trình test.
- Tại `web`, chạy `npm run api:generate`, `npm run build`, `npm test` và `npm run format:check`. Khi Docker đã sẵn sàng ở 5173, chạy `npm run test:e2e -- e2e/exam.spec.ts --workers=2`.
- Kiểm thử bao gồm bảo vệ câu trả lời, xung đột phiên bản, nộp đồng thời, hết giờ không còn trình duyệt, quy đổi điểm có điều kiện, chọn 45 câu, đổi giờ máy khách, mất mạng và hoàn thành đề hai kỹ năng.
