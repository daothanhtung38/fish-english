# Chạy Study bằng Docker Desktop

Mở thư mục `D:\luma` và nhấp đúp `Start-LumaDocker.cmd`. Script tự mở Docker Desktop nếu cần, tạo `.env` trong lần đầu, build ảnh và chờ ba dịch vụ sẵn sàng. Lần build đầu cần kết nối mạng để tải Java, Node.js, PostgreSQL và thư viện.

Website tại http://127.0.0.1:5173. Đăng nhập `demo@luma.local`, mật khẩu mặc định `LumaDemo!2026`. Có thể dùng `editor@luma.local` hoặc `admin@luma.local` với cùng mật khẩu để thử biên tập học liệu. Nếu thay `LUMA_DEMO_PASSWORD` trong `.env`, mật khẩu mới chỉ áp dụng khi khởi tạo tài khoản lần đầu.

Trong Docker Desktop, vào **Containers → luma** để xem `web`, `api`, `db`, nhật ký, cổng truy cập và nút chạy/dừng. Các dịch vụ có healthcheck và tự chạy lại khi Docker engine khởi động, trừ khi bạn đã chủ động dừng chúng.

Có thể chạy từ PowerShell tại thư mục dự án.

```powershell
.\Start-LumaDocker.ps1
# Lần sau, dùng ảnh đã build
.\Start-LumaDocker.ps1 -NoBuild
# Dừng và giữ dữ liệu
.\Stop-LumaDocker.ps1
```

Nếu dùng terminal nhận được lệnh `docker`, có thể thao tác trực tiếp.

```powershell
docker compose up -d --build --wait
docker compose ps
docker compose logs -f api
docker compose stop
```

`web` phục vụ bản React đã build qua Nginx ở cổng 5173 và chuyển tiếp API/media cùng origin tới Java. `api` ở cổng 8080 và `db` ở cổng 5432. Các cổng chỉ mở trên máy hiện tại. Khi sửa mã nguồn, chạy lại script để build lại ảnh. Script chạy local `Start-Luma.ps1` sử dụng cùng cổng với Docker, cần dừng phiên local trước khi dùng Docker.

PostgreSQL dùng volume `luma_pgdata`. Dữ liệu này độc lập với cơ sở dữ liệu H2 trong `backend/.data` của phiên local cũ. Tài khoản và học liệu mẫu được nạp trong môi trường Docker phát triển qua hai profile `local,postgres`. Không tự sao chép tài khoản đã tạo hoặc các sửa đổi từ H2. Không xóa volume nếu muốn giữ dữ liệu. `docker compose down` giữ volume, còn `docker compose down -v` sẽ xóa dữ liệu PostgreSQL.

Cấu hình này phục vụ phát triển cục bộ với tài khoản mẫu. Những màn hình chưa có API vẫn dùng dữ liệu cố định như mô tả tại [PROFESSIONAL-UI.md](PROFESSIONAL-UI.md).
