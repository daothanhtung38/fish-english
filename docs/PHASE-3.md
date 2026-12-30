# Giai đoạn 3 · Phòng nghe chép Fish English

## Dùng thử

[Phòng học](previews/phase3/study-desktop-room.png) · [Chữa bài](previews/phase3/study-desktop-feedback.png) · [Cài đặt](previews/phase3/study-mobile-settings.png) · [Kết quả](previews/phase3/study-mobile-result.png)

Mở [Lunch plan trên Docker](http://127.0.0.1:5173/lessons/dictation/lunch-plan) hoặc [Lunch plan trong IntelliJ](http://127.0.0.1:5174/lessons/dictation/lunch-plan). Hai môi trường dùng hai cơ sở dữ liệu độc lập. Đăng nhập rồi vào **Nghe chép** và chọn một bài từ thư viện. Bài đã xuất bản có chế độ dictation cũng có nút **Nghe chép** trên trang chi tiết.

1. Phát câu đầu và nhập `We meet noon`. Khi kiểm tra, từ thiếu là `at` ở vị trí 2. Điểm câu là 75%, tiến độ bài là 1/2.
2. Nhấn **Làm lại**, mở gợi ý thứ tư và gõ `We meet at noon.`. Điểm vẫn là 75%. Nếu làm lại không mở gợi ý và gõ `WE MEET AT NOON!`, điểm là 100%. Tiến độ vẫn là 1/2.
3. Thêm ghi chú riêng cho câu đầu. Tải lại hoặc đăng nhập cùng tài khoản trên thiết bị khác và mở cùng bài. Phiên tiếp tục ở câu chưa nộp đầu tiên. Chọn câu đầu để xem lại ghi chú.
4. Nộp `Please bring a notebook.` ở câu thứ hai và nhấn **Xem kết quả**. Điểm lần đầu và điểm tốt nhất là trung bình điểm từng câu, làm tròn đến phần trăm nguyên. Chọn một dòng để xem lại hoặc **Làm lại bài** để bắt đầu phiên mới.
5. Kiểm tra tốc độ 0,5× và 2×, chế độ lặp hoặc nghe liên tục trong cài đặt. Câu 1 kết thúc ở 2.700 ms, câu 2 bắt đầu ở 2.900 ms. Không tô sáng câu nào trong khoảng trống.

| Thao tác | Phím tắt |
|---|---|
| Phát hoặc dừng | Alt + P |
| Nghe lại câu | Ctrl + Enter |
| Câu trước hoặc tiếp theo | Ctrl + ← hoặc Ctrl + → |
| Nộp khi đang nhập | Enter |
| Xuống dòng | Shift + Enter |

Mức Dễ hiển thị độ dài các từ, Vừa chỉ hiện số thứ tự, Khó ẩn các ô gợi ý. Chuyển mức không xóa gợi ý đã mở. Bản dịch tiếng Việt có thể tắt trong cài đặt. Bài Lunch plan dùng hai câu trong lộ trình và tệp WAV dài 6,1 giây tổng hợp cục bộ bằng Windows Speech. Dữ liệu mẫu được nạp ở profile local.

## Hợp đồng và luồng dữ liệu

Các đường dẫn API dưới đây có tiền tố `/api/v1`. Dùng cookie phiên đăng nhập và gửi `X-CSRF-TOKEN` với thao tác ghi. Xem [OpenAPI](../contracts/openapi.yaml).

| Phương thức | Công dụng |
|---|---|
| GET /lessons/{slug}?mode=dictation | Thông tin bài, media, mốc và độ dài từ. Chưa trả câu chuẩn hoặc bản dịch. |
| POST /sessions | Nhận lessonId, revisionId, mode, resume và clientKey. Khi resume, mở lại phiên gần nhất của bài với revision đã cố định. |
| GET /sessions/{id} | Phiên của chủ tài khoản, cursor tính từ 1, kết quả các câu đã nộp, gợi ý và ghi chú. |
| POST /sessions/{id}/hints | Nhận segmentId và index tính từ 0. Mỗi lần chỉ trả từ được chọn. |
| POST /sessions/{id}/attempts | Nhận segmentId, answer, revealedIndices, clientKey và durationMs tùy chọn. Trả điểm, diff, câu chuẩn, bản dịch và tiến độ. |
| PUT /sessions/{id}/note | Nhận segmentId và body. Chuỗi trống xóa ghi chú của người đang học. |

Flyway V5 thêm study_session, study_open_request, attempt, segment_completion, study_hint và study_note. Java kiểm tra người sở hữu, quyền Plus, trạng thái bài và revision của câu. Các giao dịch ghi theo cùng người học sử dụng khóa hàng, kèm ràng buộc duy nhất trong cơ sở dữ liệu. Cùng khóa và cùng nội dung trả lại kết quả cũ. Đổi nội dung với khóa cũ hoặc đưa câu khác revision vào phiên trả HTTP 409.

DictationScorer dùng phiên bản `dictation-v1`. Chuẩn hóa NFKC, chữ thường, dấu nháy và dấu câu. Chi phí mỗi lần thay, thiếu hoặc thêm một từ là 1. Khi bằng điểm, ưu tiên khớp, thay, thiếu rồi thêm. Mỗi từ khớp nhờ gợi ý tính thêm một lỗi. Điểm là 100 nhân số từ chuẩn trừ lỗi, chia số từ chuẩn, làm tròn một lần và chặn ở 0. Máy chủ hợp nhất các vị trí gợi ý đã mở với danh sách gửi lên. Một từ sai không bị trừ thêm vì từng mở gợi ý.

Mỗi lần nộp hợp lệ đầu tiên hoàn thành một câu trong phiên. Mỗi lần làm lại lưu một attempt riêng. Một tài khoản chỉ có một bản ghi hoàn thành cho cùng revision, mode và segment, kể cả khi luyện lại từ đầu. Ghi chú gắn với tài khoản và câu, độc lập với lần luyện.

## Vị trí mã và kiểm thử

- Java dùng bố cục controllers, services, repositories, models/dtos. Các lớp chính là StudyController, StudyService, DictationScorer, StudyRepository, StudyModels.
- React dùng [StudyRoom](../web/src/features/study/StudyRoom.tsx), LessonPlayer, useMediaController, TranscriptPanel, DictationInput và AnswerDiff. Tất cả cùng đọc đồng hồ của một phần tử media.
- Trong thư mục backend, chạy `./mvnw verify`. Kiểm thử PostgreSQL cần POSTGRES_TEST_URL, POSTGRES_TEST_USER và POSTGRES_TEST_PASSWORD trỏ tới database thử riêng. Nếu Java trên Windows báo lỗi tên múi giờ Asia/Saigon, đặt JAVA_TOOL_OPTIONS thành `-Duser.timezone=Asia/Ho_Chi_Minh` trong phiên thử.
- Trong thư mục web, chạy `npm run api:generate`, `npm run format:check`, `npm test`, `npm run build`. Khi website đang chạy ở cổng 5173, dùng `npm run test:e2e -- e2e/study.spec.ts --workers=2`. Playwright tạo tài khoản thử riêng và mô phỏng mất phản hồi sau khi máy chủ đã lưu.
- Các ảnh kiểm thử ở thư mục test-results/screenshots được tạo lại mỗi lần chạy Playwright.

## Phạm vi lưu trữ

Tiến độ đã nộp, điểm và ghi chú đã lưu nằm trên máy chủ. Nháp chưa nộp và yêu cầu chờ gửi lại lưu trong sessionStorage của tab, theo người và phiên. Nếu trình duyệt chặn lưu trữ, chỉ giữ trong bộ nhớ. Trang chủ dùng mã phiên gần nhất lưu trên thiết bị, còn mở lại cùng bài sẽ tìm phiên trên máy chủ. Thống kê thời gian theo ngày và lịch sử tổng hợp thuộc giai đoạn 4.

Chế độ dictation ẩn đáp án trước khi chấm. Trang chi tiết song ngữ của thư viện vẫn cho xem lời thoại theo quyền như giai đoạn 2. Đây là luồng tự luyện. Các thẻ có nhãn Mẫu tại /practice vẫn là bài minh họa cục bộ, không ghi điểm vào Java.
