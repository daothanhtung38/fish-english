# Bố cục backend

Backend đã được sắp xếp theo các lớp như ảnh tham chiếu. Giữ package gốc `vn.luma` và lớp chạy `LumaApplication` của dự án.

```text
backend/
└── src/
    ├── main/
    │   ├── java/vn/luma/
    │   │   ├── configs/
    │   │   │   └── SecurityConfig.java
    │   │   ├── controllers/
    │   │   │   ├── IdentityController.java
    │   │   │   ├── CatalogController.java
    │   │   │   └── CatalogMediaController.java
    │   │   ├── exceptions/
    │   │   │   ├── ApiException.java
    │   │   │   └── ApiErrors.java
    │   │   ├── mapper/
    │   │   │   ├── IdentityMapper.java
    │   │   │   └── CatalogMapper.java
    │   │   ├── models/
    │   │   │   ├── configuration/
    │   │   │   │   └── DemoProperties.java
    │   │   │   ├── dtos/
    │   │   │   │   ├── IdentityModels.java
    │   │   │   │   └── CatalogModels.java
    │   │   │   ├── entities/
    │   │   │   │   ├── Learner.java
    │   │   │   │   ├── Identity.java
    │   │   │   │   └── Preference.java
    │   │   │   ├── global/
    │   │   │   │   ├── Page.java
    │   │   │   │   └── ApiErrorResponse.java
    │   │   │   └── security/
    │   │   │       └── AccountRole.java
    │   │   ├── operations/
    │   │   │   ├── DemoSeed.java
    │   │   │   └── CatalogDemoSeed.java
    │   │   ├── redis/
    │   │   │   └── package-info.java
    │   │   ├── repositories/
    │   │   │   ├── LearnerRepository.java
    │   │   │   ├── IdentityRepository.java
    │   │   │   ├── PreferenceRepository.java
    │   │   │   └── CatalogRepository.java
    │   │   ├── services/
    │   │   │   ├── IdentityService.java
    │   │   │   └── CatalogService.java
    │   │   └── LumaApplication.java
    │   └── resources/
    │       ├── db/migration/
    │       ├── static/media/
    │       ├── catalog-demo.json
    │       ├── catalog-draft-examples.json
    │       └── application*.yaml
    └── test/
        ├── java/vn/luma/
        └── resources/
```

| Thư mục | Trách nhiệm |
|---|---|
| `controllers` | Nhận HTTP request, kiểm tra đầu vào, lấy người đăng nhập, gọi service và trả response |
| `services` | Nghiệp vụ tài khoản/học liệu, transaction, điều kiện xuất bản, version và quyền đọc nội dung |
| `repositories` | Truy cập cơ sở dữ liệu. Tài khoản dùng Spring Data JPA, học liệu dùng JdbcTemplate với SQL gắn tham số |
| `models/configuration` | Model cấu hình có kiểu, hiện dùng DemoProperties để đọc luma.demo-password ở profile local |
| `models/dtos` | Request/response của tài khoản và học liệu, nhóm trong IdentityModels và CatalogModels |
| `models/entities` | Entity JPA Learner, Identity và Preference |
| `models/global` | Model dùng chung Page và ApiErrorResponse |
| `models/security` | Enum AccountRole cho LEARNER, EDITOR, ADMIN, dùng trong đăng ký, seed và cấu hình phân quyền |
| `mapper` | Chuyển entity hoặc ResultSet thành DTO, không truy vấn database |
| `exceptions` | Exception dùng chung và xử lý lỗi API tập trung |
| `operations` | Tác vụ khởi tạo dữ liệu local khi ứng dụng chạy |
| `redis` | Package chuẩn bị cho tích hợp Redis sau này, hiện có chú thích phạm vi trong `package-info.java` |
| `configs` | Cấu hình Spring Security, PasswordEncoder và đăng nhập theo phiên |

Luồng chính là `Controller → Service → Repository → Database`, mapper chuyển dữ liệu ở ranh giới giữa các lớp. Controller và service không dùng JdbcTemplate trực tiếp. Phần SQL trước đây trong CatalogService đã chuyển sang CatalogRepository. Mapper tài khoản chỉ xuất DTO hồ sơ, không đưa mật khẩu hoặc entity đăng nhập ra API.

Spring Boot tiếp tục quét các lớp từ package `vn.luma`, tìm entity trong `models/entities` và repository trong `repositories`. Các JSON tài khoản và học liệu giữ cấu trúc đang sử dụng. API danh sách bài hỗ trợ thêm `duration` và `ids` để lọc theo thời lượng và danh sách bài đã lưu. Redis chưa được thêm dependency hay cấu hình kết nối, các phiên hiện tại tiếp tục dùng Spring Session JDBC.

Khi viết tính năng mới, thêm endpoint ở `controllers`, nghiệp vụ ở `services`, truy vấn ở `repositories`, DTO ở `models/dtos`, entity ở `models/entities` và chuyển đổi dữ liệu ở `mapper`. Các model dùng chung đặt trong `models/global`, model cấu hình trong `models/configuration`, kiểu bảo mật trong `models/security`. Đặt tác vụ vận hành/khởi tạo vào `operations` khi cần.

Chạy `./scripts/backend.ps1 -Task test -Offline` từ thư mục dự án để kiểm tra backend. Bộ PostgreSQL cần cấu hình database test riêng như hướng dẫn trong README. Chạy browser test bằng `npm run test:e2e` tại `web` với backend local đang hoạt động.

Bản sao các file Java và thư mục build cũ nằm tại `.run/before-backend-layout/20261230-163245`. Dữ liệu tài khoản và học liệu trong `backend/.data` được giữ nguyên.

Lần chia nhỏ models và đổi giao diện tiếp theo được sao lưu tại `.run/before-models-ui/20261230-164651`. Giao diện mới được mô tả trong [REFERENCE-UI.md](REFERENCE-UI.md).

Sau lần chia nhỏ models và đổi giao diện, đã build lại từ target trống, chạy đạt 21 kiểm thử Java/H2, 5 kiểm thử React và 16 kiểm thử trình duyệt desktop/mobile, rồi khởi động lại ứng dụng. Bộ PostgreSQL bỏ qua 21 kiểm thử vì chưa cấu hình database test. Giao diện giữ các điều kiện lọc theo URL mới nhất.
