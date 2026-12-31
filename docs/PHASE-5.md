# Giai đoạn 5 · Từ điển, sổ tay và ôn tập

## Dùng thử

Mở [bản IntelliJ](http://127.0.0.1:5174/vocabulary) hoặc [bản Docker](http://127.0.0.1:5173/vocabulary) rồi đăng nhập. IntelliJ lưu dữ liệu vào H2, Docker dùng PostgreSQL. Để thử đồng bộ giữa hai tab, hãy dùng cùng tài khoản và cùng cổng.

1. Vào `/lessons/shadowing/coffee`. Bấm **like** trong câu tiếng Anh, chọn nghĩa động từ và bấm **Lưu từ**. Bạn cũng có thể tra từ trong phụ đề hoặc trong đáp án sau khi chấm nghe chép.
2. Vào `/lessons/plans-for-the-weekend`, bấm **like** trong phụ đề và chọn **Lưu ngữ cảnh** cho cùng nghĩa.
3. Mở **Từ vựng → Sổ tay của tôi**. Bấm **2 ngữ cảnh** để đọc lại hai câu của cùng một thẻ. Tra **like** và chọn thêm nghĩa khác để tạo thẻ thứ hai.
4. Từ **Trang chủ**, bấm vào số thẻ đến hạn. Đọc từ và câu gợi ý, thử nhớ nghĩa, chọn **Xem nghĩa** rồi tự đánh giá. Có thể kết thúc sớm hoặc ôn tiếp từng lượt tối đa 20 thẻ.
5. Thử mở `/review/cards` ở hai tab trước khi đánh giá. Đánh giá cùng thẻ ở cả hai tab. Tab thứ hai sẽ báo lịch đã đổi và tải lại hàng đợi.

## Từ và bộ thẻ

- Dùng **Ctrl K** hoặc vào `/dictionary?q=bank` để tra từ hoặc cụm từ. Trình tra cứu đối sánh chính xác sau khi chuẩn hóa chữ hoa, khoảng trắng và dấu nháy.
- Dữ liệu khởi tạo có 98 từ và cụm từ, 106 nghĩa, 7 bộ chính thức và 2 bộ cộng đồng. Đây là bộ dữ liệu nội bộ cho bài mẫu. Khi chưa có từ cần tìm, có thể thêm nghĩa và ví dụ riêng ở `/my-vocabulary?dialog=newWord`.
- Phiên âm IPA và giọng đọc tùy thuộc dữ liệu của từng từ. Khi chưa có tệp âm thanh, nút loa dùng giọng đọc tiếng Anh được trình duyệt hỗ trợ.
- Tìm theo tên, chủ đề và trình độ trong `/vocabulary`. Xem từng nhóm ở `/vocabulary/conversation`. Có thể lưu một nghĩa, lưu cả bộ hoặc tạo bộ mới từ sổ tay.
- Bộ tại `/vocabulary/community` chỉ chia sẻ các nghĩa công khai. Từ tự nhập, câu từng gặp và lịch ôn của tài khoản vẫn riêng tư.

## Lịch ôn phiên bản 1

Thẻ mới đến hạn ngay. Thời điểm tiếp theo tính từ lúc máy chủ ghi nhận đánh giá. Giao diện hiển thị theo múi giờ của tài khoản.

| Mức | Khoảng cách tới lượt tiếp theo |
| --- | --- |
| Khó | 10 phút, tăng số lần quên |
| Thường | Gấp đôi khoảng cũ, ít nhất 1 ngày |
| Dễ | Gấp ba khoảng cũ, ít nhất 3 ngày |

Khoảng cách tối đa là 365 ngày. Lưu lại cùng một nghĩa ở câu khác giữ nguyên lịch ôn.

## Backend và kiểm thử

[Hợp đồng OpenAPI](../contracts/openapi.yaml) dùng tiền tố `/api/v1`. Các thao tác ghi dùng phiên đăng nhập và token CSRF của ứng dụng.

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| GET | `/dictionary` | Tra theo `q`, `locale` và `contextId` nếu có |
| GET, POST | `/saved-items` | Đọc sổ tay, lưu nghĩa với vị trí từ trong câu nếu có |
| POST | `/saved-items/manual` | Thêm từ riêng, ngữ cảnh và bộ riêng trong cùng giao dịch |
| GET, POST | `/decks` | Lọc theo `tag`, `level`, phân trang hoặc tạo bộ |
| GET | `/decks/{slug}` | Xem nhóm, nghĩa và tiến độ theo tài khoản |
| POST | `/decks/{slug}/save` | Lưu các nghĩa chưa có trong sổ tay |
| GET | `/reviews/due` | Xem lượt ôn, tổng số thẻ đến hạn, thời điểm tiếp theo |
| POST | `/reviews/{id}/rate` | Gửi `version`, `rating` và `clientKey` |
| GET | `/dashboard` | Trả các mã thẻ đến hạn trong trường `due` |

Flyway V7 tạo các bảng, chỉ mục theo người dùng và hạn ôn, cùng ràng buộc duy nhất theo người và nghĩa. V8 nạp dữ liệu ban đầu. Backend kiểm tra quyền đọc đoạn văn và vị trí từ trước khi lưu. Mỗi lần đánh giá cập nhật lịch và ghi sự kiện trong một giao dịch. Gửi lại cùng khóa và cùng nội dung trả kết quả cũ. Phiên bản đã thay đổi trả HTTP 409.

Chạy `./mvnw.cmd verify` trong `backend` với JDK 25. Xem [README](../README.md) để cấu hình PostgreSQL thử nghiệm. Trong `web`, chạy `npm test`, `npm run build` và `npm run test:e2e -- vocabulary.spec.ts` khi ứng dụng đang chạy trên cổng 5173. Kiểm thử lịch ôn dùng đồng hồ cố định. Kiểm thử trình duyệt chạy ở cả kích thước máy tính và điện thoại.
