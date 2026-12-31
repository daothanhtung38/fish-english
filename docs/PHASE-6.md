# Giai đoạn 6 · Chạy thử với người học

## Mở bản thử

| Môi trường | Web | Dữ liệu | Thư kiểm thử tính từ gốc dự án |
| --- | --- | --- | --- |
| IntelliJ | [Lộ trình](http://127.0.0.1:5174/learning-path) | H2, API 8081 | `backend/.data/mail` khi chạy từ backend |
| Docker phát triển | [Lộ trình](http://127.0.0.1:5173/learning-path) | PostgreSQL, API 8080 | `.run/mail` |
| Staging nội bộ | [Đăng ký](https://localhost:5443/register) | PostgreSQL riêng, API đi qua Nginx | `.run/staging/mail` |

Mỗi môi trường có cơ sở dữ liệu riêng. Khi mở cả hai bản phát triển trên cùng địa chỉ IP, các cổng dùng chung cookie của trình duyệt. Dùng hai hồ sơ trình duyệt để thử song song. Bản staging chỉ lắng nghe trên loopback và không tạo tài khoản demo hay quản trị mặc định.

1. Đăng ký bằng địa chỉ thử nghiệm, chọn mục tiêu và trình độ. Tại Trang chủ, chọn **Xác minh email**. Tìm thư có dòng To khớp địa chỉ trong thư mục tương ứng. Nhập mã gồm sáu chữ số. Bản thử cho phép học trước khi xác minh.
2. Mở **Lộ trình**. Bài đang học được ưu tiên trước. Các bài miễn phí đã xuất bản được xếp theo độ gần của CEFR và chủ đề. Giao tiếp và du lịch ưu tiên Shadowing. Các mục tiêu khác ưu tiên nghe chép. Khi chưa có bài thi phù hợp, ứng dụng chọn chủ đề học tập hoặc công việc. Một bài hoàn thành ở một chế độ được tính một lần.
3. Trong Shadowing, mở **Coffee with a friend**, bấm từ **like**, chọn nghĩa và lưu. Ghi âm, nghe lại và hoàn thành từng câu. Trở lại Trang chủ để ôn thẻ. Các bước đầu tiên đã xong được đánh dấu trong lộ trình. Có thể ẩn hướng dẫn trên Trang chủ.
4. Tại **Cài đặt**, kiểm tra trạng thái xác minh, yêu cầu thay mật khẩu hoặc đăng xuất tất cả thiết bị. Trang đăng nhập cũng có **Quên mật khẩu?**. Liên kết trong thư đặt lại mật khẩu dùng một lần trong 20 phút. Mật khẩu mới thu hồi các phiên cũ.
5. Vào **Góp ý** để chấm sao và gửi nhận xét. Mặc định chỉ người viết và quản trị viên đọc được. Chọn chia sẻ để công khai nội dung và số sao ẩn danh. Dùng **Báo lỗi và hỗ trợ** để gửi yêu cầu riêng. Trang liên hệ, quyền riêng tư và điều khoản mở được trước khi đăng nhập.

## Tài khoản và thư

Flyway V9 tạo trạng thái xác minh, thử thách tài khoản, mốc ghi âm, lựa chọn ẩn hướng dẫn và phản hồi. Mã xác minh có hiệu lực 10 phút, tối đa 5 lần sai. Hai lần gửi cách nhau ít nhất 45 giây. Mã xác minh được băm qua PasswordEncoder. Chỉ dấu băm của khóa đặt lại được lưu trong bảng thử thách. Đường dẫn đặt lại dùng phần sau dấu # và client gửi khóa trong thân POST.

Thư thử được ghi vào tệp cục bộ có chứa mã hoặc liên kết. Chỉ dùng tài khoản thử nghiệm, hạn chế quyền đọc thư mục và dọn thư đã hết hạn. Không đưa các tệp này vào Git, ảnh chụp hay tài liệu gửi người học. Môi trường production không dùng thư mục thử. Để gửi thư thật cần cấu hình dịch vụ HTTPS qua `LUMA_MAIL_URL`, `LUMA_MAIL_KEY`, `LUMA_MAIL_FROM` và origin web tin cậy `LUMA_WEB_ORIGIN`. Dịch vụ nhận POST JSON gồm from, to (mảng địa chỉ), subject và text, xác thực Bearer và trả HTTP 2xx khi nhận thư. Chưa thử dịch vụ thư bên ngoài.

Giới hạn theo IP cho đăng ký, đăng nhập, khôi phục, xác minh, liên hệ và đánh giá chạy trong bộ nhớ từng tiến trình. Sau tám lần đăng nhập không thành công cho một địa chỉ, yêu cầu tiếp theo bị giới hạn trong cửa sổ 10 phút. Trước khi mở rộng thành nhiều máy chủ cần chuyển bộ đếm sang nơi lưu dùng chung. Mã và số lần sai khi xác minh được lưu trong cơ sở dữ liệu.

## Giám sát

Tài khoản ADMIN vào **Cài đặt → Theo dõi bản thử** hoặc [bảng quản trị cục bộ](http://127.0.0.1:5174/admin/pilot). Bảng tổng hợp số tài khoản người học đã đăng ký, chọn mục tiêu, mở bài, hoàn thành ít nhất một câu và hoàn thành trọn bài. Cột chưa tiếp tục là chênh lệch hai bước kế tiếp tại thời điểm truy vấn. Đây là số đang dừng ở mỗi bước, không kết luận ai đã bỏ học vĩnh viễn. Ghi âm, lưu từ và ôn thẻ được đếm riêng vì các bước có thể đảo thứ tự.

Báo cáo chỉ sử dụng mốc hoạt động và số lượng. Trình duyệt gửi POST rỗng sau khi ghi âm thành công. Bản ghi ở trong bộ nhớ tab. Mục quản trị hiển thị riêng 100 phản hồi gần nhất để hỗ trợ người học. API quản trị yêu cầu vai trò ADMIN. Xem [hợp đồng API](../contracts/openapi.yaml) để biết kiểu dữ liệu.

- Backend ghi `PILOT_ALERT` khi API gặp lỗi máy chủ hoặc lỗi gửi thư. Bộ đếm HTTP 5xx khởi tạo lại khi Java khởi động.
- Nginx ghi cảnh báo 5xx vào `.run/staging/alerts/api-errors.log`. Tiến trình monitor kiểm tra sức khỏe mỗi 15 giây sau 30 giây đầu và ghi thay đổi vào `health.log`. Không chuyển thông tin ra kênh bên ngoài.
- Trên máy hiện tại dùng PowerShell trong thư mục gốc với Docker Desktop, Git for Windows và Node.js. Chứng chỉ tự ký cho localhost có hiệu lực 90 ngày. Chưa cài vào kho tin cậy của hệ điều hành. Trước khi mở thử công khai phải dùng tên miền và chứng chỉ tin cậy, cấu hình dịch vụ thư, quyền quản trị, chính sách dữ liệu và kênh nhận cảnh báo phù hợp.

```powershell
.\scripts\Pilot.ps1 -Action Start -Build
.\scripts\Pilot.ps1 -Action Status
node scripts/verify-pilot.mjs
```

Lệnh Start dùng ảnh Docker của dự án. Thêm -Build sau khi đổi mã. Thư mục media staging được nạp từ các tệp mẫu nếu thiếu. Các tệp đã tồn tại được giữ nguyên. Dùng `.\scripts\Pilot.ps1 -Action Stop` nếu cần dừng riêng staging.

## Sao lưu và thử phục hồi

```powershell
$id = .\scripts\Pilot.ps1 -Action Backup
.\scripts\Pilot.ps1 -Action Drill -Snapshot $id
```

- Bản sao trong `.run/snapshots/<id>` gồm PostgreSQL dạng custom, media tại máy và manifest SHA-256. Bỏ qua phiên đăng nhập, thuộc tính phiên và mã khôi phục. Liên kết media bên ngoài chỉ lưu URL. Nên chạy ở thời điểm không có thay đổi dữ liệu khi đối chiếu số bản ghi.
- Drill kiểm tra mã băm, phục hồi vào volume và dự án Compose mới trên cổng 5444, so sánh số bản ghi, mở trang qua HTTPS, đọc danh sách bài và đối chiếu nội dung tệp âm thanh thực tế. Sau đó cụm thử phục hồi được dọn. Bản sao và cơ sở dữ liệu staging được giữ nguyên.
- Bản sao chứa dữ liệu tài khoản. Chỉ có bản cục bộ, chưa mã hóa hay chuyển ra kho lưu trữ ngoài máy. Thao tác phục hồi này không ghi đè môi trường đang sử dụng.

## Kiểm thử

Chạy Maven như hướng dẫn ở [README](../README.md). Trong web, chạy `npm test`, `npm run build`, `npm run format:check` và `npm run test:e2e` với bản Docker đang chạy. Để chạy riêng luồng giai đoạn 6 trên staging đã bật, dùng một phiên PowerShell riêng tại thư mục web.

```powershell
$env:TEST_STAGING='1'
$env:TEST_OUTBOX='../.run/staging/mail'
npm run test:e2e -- pilot.spec.ts --workers=2
```

Kiểm thử Playwright dùng Chromium với kích thước máy tính và điện thoại. Micro dùng tín hiệu giả lập hoặc tình huống bị chặn. Khung nhìn 360 × 390 mô phỏng khoảng trống khi bàn phím mở. Kiểm tra cả phím Enter, Escape, lỗi kết nối, gửi lại, tải lại, mã hết hạn, thu hồi phiên và quyền truy cập. Trước khi mời người học, cần kiểm tra thêm trên thiết bị thật với bàn phím và micro thật.
