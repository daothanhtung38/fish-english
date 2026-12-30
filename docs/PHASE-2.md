# Giai đoạn 2 — Thư viện và nguồn học liệu

Mã nguồn tại `D:\luma`. Giao diện giữ thương hiệu Study, logo mặt ếch, xanh lá, sidebar gọn và bố cục phủ chiều ngang đã duyệt. Phần này nối dữ liệu thật từ Spring Boot tới React, tiếp nối tài khoản và mục tiêu của giai đoạn 1.

Backend được chia theo các thư mục controller, service, repository, model và mapper. Xem [bố cục backend](BACKEND-STRUCTURE.md) để tìm đúng lớp khi sửa chức năng.

## Mở và sử dụng

Chạy `./Start-Luma.ps1 -Offline` từ thư mục dự án nếu ứng dụng chưa chạy. Dừng bằng `./Stop-Luma.ps1`.

| Trang | Chức năng |
|---|---|
| `/dashboard` | Giới thiệu bài học và gợi ý lấy từ catalog đã xuất bản |
| `/topics` | Tìm từ khóa, lọc chủ đề, CEFR, chế độ học, thẻ, miễn phí/Plus, sắp xếp và phân trang |
| `/topics/:topic` | Thư viện theo chủ đề |
| `/dictation` | Những bài hỗ trợ nghe chép |
| `/shadowing` | Những bài hỗ trợ Shadowing |
| `/lessons/:slug` | Chi tiết, nguồn nghe audio/video, mốc câu và bản dịch tiếng Việt |
| `/editor/lessons` | Danh sách học liệu, tìm kiếm, trạng thái, mở nháp, tạo bản sửa, lưu trữ và khôi phục |
| `/editor/lessons/new` | Soạn bài bằng biểu mẫu hoặc nhập JSON |
| `/editor/revisions/:id` | Sửa nháp, xem trước, xuất bản và xem phiên bản đã đăng |

Giao diện thư viện yêu cầu đăng nhập như các trang học hiện tại. Các API catalog đã xuất bản có thể đọc công khai. Backend luôn kiểm tra quyền tại API biên tập.

Tài khoản local `editor@luma.local` hoặc `admin@luma.local`, mật khẩu mặc định `LumaDemo!2026`, có quyền biên tập. `demo@luma.local` cùng mật khẩu là học viên. Các tài khoản mẫu chỉ được tạo ở profile `local`. Nếu đã đặt `LUMA_DEMO_PASSWORD` trước lần khởi tạo đầu tiên thì dùng mật khẩu đã đặt.

## Quy trình đăng bài không sửa code

1. Đăng nhập bằng tài khoản EDITOR hoặc ADMIN, vào **Quản lý học liệu → Thêm bài học**.
2. Điền tiêu đề, slug duy nhất, mô tả, CEFR, quyền học và chế độ hỗ trợ. Chọn chủ đề/thẻ, hoặc thêm danh mục ngay tại biểu mẫu.
3. Khai báo ảnh, audio/video, thời lượng bằng mili giây và thông tin nguồn/quyền sử dụng. Dùng tài nguyên `/assets/`, `/media/` đã có hoặc URL HTTPS của tệp mà bạn có quyền sử dụng.
4. Thêm từng câu gồm mốc bắt đầu/kết thúc, câu tiếng Anh, bản dịch tiếng Việt và người nói. Hoặc tải mẫu `/examples/lesson-template.json`, chỉnh dữ liệu rồi nhập tệp/dán JSON.
5. **Lưu bản nháp**, mở **Xem trước** để kiểm tra nguồn và phụ đề. Chỉ nhấn **Xuất bản** sau khi đã lưu các thay đổi. Các trường còn thiếu có thể được lưu ở bản nháp.
6. Mở thư viện bằng tài khoản học viên. Bài mới đã đăng xuất hiện mà không phải build lại web.

Đã hỗ trợ nhập nội dung qua biểu mẫu/JSON và tham chiếu URL tệp. Giai đoạn này chưa có tải tệp media lên server, lấy transcript YouTube, AI tạo bài hay xử lý video nền. Khi dùng nguồn HTTPS ngoài hệ thống, biên tập viên kiểm tra quyền và khả năng phát bằng chức năng xem trước.

## Dữ liệu và phiên bản

Flyway V3 bổ sung `catalog_topic`, `catalog_tag`, `catalog_lesson`, `catalog_revision`, `catalog_media`, `catalog_revision_topic`, `catalog_revision_tag`, `catalog_segment` và `catalog_translation`. V4 thêm 4 chủ đề, 3 thẻ khởi đầu. Dữ liệu tài khoản và phiên đăng nhập cũ được giữ lại.

`lesson` có đường dẫn ổn định và con trỏ tới phiên bản đang xuất bản. Mỗi phiên bản có media, danh mục và phụ đề riêng. Bản PUBLISHED được giữ nguyên. **Tạo bản sửa** sao chép nội dung thành DRAFT tiếp theo, bài đang đăng tiếp tục phục vụ phiên bản cũ đến lần xuất bản mới. Tối đa một bản DRAFT cho mỗi bài. Lưu trữ ẩn bài khỏi catalog, khôi phục hiển thị lại bản đang đăng.

Các thao tác ghi dùng transaction, khóa hàng lesson và kiểm tra `version`. Bản nháp cũ hoặc lệnh lặp trên phiên bản đã đăng nhận HTTP 409. Biểu mẫu giữ dữ liệu đang nhập khi lưu lỗi. Tải lại trang để lấy bản mới trước khi nhập lại phần thay đổi của bạn. Các truy vấn catalog dùng SQL gắn tham số qua JdbcTemplate, còn tài khoản tiếp tục dùng JPA.

Xuất bản yêu cầu mô tả, bìa, ít nhất một chủ đề, nguồn nghe, thời lượng, thông tin quyền và tối thiểu một câu có bản dịch. Mốc phải thỏa `0 ≤ startMs < endMs ≤ durationMs`, được sắp xếp và không chồng lấn. Nguồn `/media/` nội bộ phải có tệp thật. Các URL không an toàn và danh mục không tồn tại bị từ chối. Giới hạn 500 câu, nguồn tối đa 4 giờ, nhập JSON trên giao diện tối đa 1,5 MB.

## Dữ liệu mẫu

Profile local nạp 6 bài đã đăng, gồm 5 bài miễn phí và 1 bài Plus. Mỗi bài có 2 câu tự biên soạn, bản dịch và audio tổng hợp cục bộ bằng Windows Speech. Mốc đo theo độ dài các tệp audio thật. Các đoạn này ngắn, dùng kiểm chứng luồng dữ liệu, chưa phải kho học liệu hoàn chỉnh.

| Slug | CEFR | Quyền |
|---|---|---|
| `coffee-with-a-friend` | A2 | Miễn phí |
| `a-weekend-in-london` | B1 | Miễn phí |
| `small-talk-at-work` | B1 | Miễn phí |
| `my-first-day-at-college` | A2 | Miễn phí |
| `plans-for-the-weekend` | A1 | Miễn phí |
| `the-power-of-a-pause` | B2 | Plus |

Hai bản nháp `draft-missing-translation` và `draft-unavailable-media` chỉ hiện cho biên tập viên, dùng kiểm tra trường hợp thiếu bản dịch và tệp âm thanh lỗi. Seed dựa trên slug, không ghi đè nội dung bạn đã sửa khi khởi động lại. File mẫu nằm ở `backend/src/main/resources/catalog-demo.json`, `catalog-draft-examples.json` và `web/public/examples/lesson-template.json`.

## Quyền và API

| Phương thức | Đường dẫn dưới `/api/v1` | Quyền |
|---|---|---|
| GET | `/topics`, `/tags` | Công khai |
| GET | `/lessons` | Công khai, chỉ bài đã đăng và chưa lưu trữ |
| GET | `/lessons/{slug}` | Công khai, nội dung Plus bị khóa với khách/LEARNER |
| GET, POST | `/editor/lessons` | EDITOR, ADMIN |
| GET, PUT | `/editor/revisions/{id}` | EDITOR, ADMIN |
| POST | `/editor/revisions/{id}/publish` | EDITOR, ADMIN, gửi version |
| POST | `/editor/lessons/{id}/revisions` | EDITOR, ADMIN, gửi baseRevisionId |
| POST | `/editor/lessons/{id}/archive`, `/restore` | EDITOR, ADMIN, gửi version |
| POST | `/editor/topics`, `/editor/tags` | EDITOR, ADMIN |

Tìm bài với `q`, `topic`, `tag`, `level`, `mode`, `tier`, `sort`, `cursor`, `limit`. `sort` nhận `newest`, `shortest`, `title`. Cursor hiện là offset số, tối đa 24 bài/lần. Bộ lọc được giữ trên URL, truy vấn cũ có tín hiệu hủy, cache phân biệt bộ lọc. Những bài có nhiều danh mục/thẻ không bị đếm trùng.

Bài Plus trả metadata và lý do khóa, `media=null`, `segments=[]` cho khách/LEARNER. EDITOR/ADMIN được xem trước để biên tập. Chưa triển khai mua gói và entitlement người học. Endpoint `/media/{fileName}` kiểm tra quyền với tệp nội bộ, gửi `Cache-Control: no-store`, trả 404 khi không được đọc. Không đưa thư mục media ra nginx/static công khai để tránh bỏ qua kiểm tra này. URL HTTPS ngoài hệ thống có cơ chế truy cập của bên lưu trữ.

Mọi thao tác ghi tiếp tục dùng phiên và CSRF của giai đoạn 1. React sử dụng các kiểu sinh từ `contracts/openapi.yaml`. Sau thay đổi hợp đồng, chạy `npm run api:generate` trong `web`.

## Kiểm thử và vận hành

```powershell
# Tại D:\luma
./scripts/backend.ps1 -Task test -Offline

# Tại D:\luma\web
npm test
npm run api:generate
npm run format:check
npm run build
npm run test:e2e
```

Browser test yêu cầu backend profile local đang chạy, có tài khoản demo và dữ liệu mẫu. Playwright tạo bài thử riêng rồi lưu trữ chúng sau khi kiểm tra. Bài thử có slug `browser-...`, có thể tìm trong danh sách học liệu đã lưu trữ. CI khởi động profile local trên H2 in-memory riêng để chạy cùng bộ kiểm thử, và dùng PostgreSQL riêng cho kiểm thử tích hợp Java.

Kiểm thử Java kiểm tra đăng nhập/phân quyền, bản nháp, xuất bản, sửa phiên bản, xung đột, mốc/dịch/media không hợp lệ, tìm kiếm, phân trang, lưu trữ/khôi phục và khóa Plus. Browser test đi qua React thật ở desktop và viewport điện thoại, bao gồm nhập JSON, nguồn nghe thật, đổi bộ lọc nhanh, quay lại giữ URL, khóa Plus, lỗi nguồn nghe và quy trình biên tập. Chạy Chromium với viewport điện thoại, chưa xác minh trên thiết bị iOS thật.

Máy hiện tại dùng H2 lưu trên đĩa. Bộ PostgreSQL được cấu hình qua `POSTGRES_TEST_URL`, `POSTGRES_TEST_USER`, `POSTGRES_TEST_PASSWORD` và tự bỏ qua nếu thiếu URL. Chưa xác minh PostgreSQL/GitHub CI trên máy này. Sao lưu trước migration nằm trong `.run/before-phase2/database`, các file nguồn cũ được lưu dưới `.run/before-phase2`.

Kết quả xác minh tại máy phát triển ngày 30/12/2026: 20 kiểm thử Java/H2, 5 kiểm thử React và 12 kiểm thử trình duyệt đều đạt. Bộ PostgreSQL có 20 kiểm thử được bỏ qua vì chưa cấu hình database test. Frontend build production thành công. Backend được đóng gói và khởi động lại với migration trên cơ sở dữ liệu local có sẵn.

Reverse proxy production cần chuyển cả `/api` và `/media` đến Spring. Dữ liệu local mẫu không tự nạp ở profile postgres/production, hãy đăng bài bằng biên tập viên có quyền. Không dùng database test cho dữ liệu thật.

Giai đoạn 3 tiếp tục phòng nghe chép, phát từng câu, nộp đáp án, chấm điểm và lưu tiến độ theo revision. Các trang `/dictation` và `/shadowing` hiện là danh sách học liệu theo chế độ, chi tiết hỗ trợ nghe nguồn và xem phụ đề.
