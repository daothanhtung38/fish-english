# Fish English · Giao diện học tiếng Anh

Mở [Tất cả tính năng](http://127.0.0.1:5173/menu) rồi tìm theo tên hoặc đường dẫn. Dùng Ctrl + K để tra từ và Esc để đóng hộp thoại. Với môi trường local, có thể điền tài khoản mẫu ngay trên [trang đăng nhập](http://127.0.0.1:5173/login).

## Cách dùng dữ liệu

- Tài khoản, mục tiêu, cài đặt, học liệu đã xuất bản, quyền truy cập và công cụ biên tập sử dụng API hiện có. Các biểu mẫu thật được giữ lại. Màn hình mã xác nhận chỉ để minh họa.
- Những tính năng chưa có API dùng dữ liệu cố định của bản thiết kế. Trạng thái của trò chơi, kết quả luyện tập, số liệu tiến độ và huy hiệu chỉ để xem thử. Tin nhắn, từ thêm vào sổ tay, bài viết và đánh giá thử nằm trong bộ nhớ của phiên giao diện, mất khi tải lại trang hoặc đổi tài khoản.
- Không có giao dịch, nâng quyền Plus, cuộc gọi, tin nhắn gửi ra ngoài, tải video YouTube, xác thực email hay chấm bài bằng AI từ các màn hình mô phỏng.
- Thư viện bổ sung ba bài gắn nhãn Mẫu. Trình duyệt đọc các câu bằng giọng có sẵn và kiểm tra văn bản tại chỗ. Thời lượng trên thẻ mẫu lấy theo bản thiết kế. Dấu lưu bài nằm trong trình duyệt theo từng tài khoản.

## Trang chủ sau đăng nhập

[Trang chủ](http://127.0.0.1:5173/dashboard) dùng một bố cục React cho máy tính và điện thoại. Trang giới thiệu ở đường dẫn gốc vẫn dành cho khách. Mục tiêu và trình độ lấy từ hồ sơ. Với tài khoản mẫu, phần tiếp tục học mở bài Coffee with a friend ở câu 8. Tài khoản khác được gợi ý bài có quyền xem, ưu tiên đúng trình độ. Số phút và ngày đã học dùng dữ liệu minh họa cho tài khoản mẫu.

Bộ lọc cho phép chuyển giữa bài nổi bật, bài theo trình độ và bài đã lưu. Chọn Xem thư viện để giữ bộ lọc khi sang thư viện. Thẻ từ đổi theo ngày trong múi giờ của người học và hỗ trợ phát âm bằng trình duyệt.

## Mã nguồn

- [Trang chủ](../web/src/features/Dashboard.tsx), [bài luyện và bộ lọc](../web/src/features/home/Practice.tsx), [từ vựng và đấu từ](../web/src/features/home/WordPractice.tsx), [giao diện](../web/src/features/home/home.css) và [kiểm thử](../web/e2e/home.spec.ts).

- [Đường dẫn và tên màn hình](../web/src/features/professional/routes.json) và [quy tắc đổi sang bố cục di động](../web/src/features/professional/mobile.json).
- [Các tệp nội dung mẫu](../web/src/features/professional/data) được nạp riêng khi mở trang. Ảnh và biểu tượng lưu tại [public/assets/professional](../web/public/assets/professional).
- [Trang và hộp thoại](../web/src/features/professional/Professional.tsx), [bố cục](../web/src/features/professional/Layout.tsx), [điều khiển](../web/src/features/professional/BlockView.tsx), [xử lý tương tác mẫu](../web/src/features/professional/Session.tsx).
- [Bài mẫu trong thư viện](../web/src/features/catalog/sampleLessons.tsx) và [kiểm thử Playwright](../web/e2e/professional.spec.ts).

## Ảnh chụp giao diện

[Trang giới thiệu](previews/professional/ok-landing.png)

| Trang | Máy tính | Điện thoại |
|---|---|---|
| Trang chủ | [1500 px](previews/professional/fish-home-1500.png) | [390 px](previews/professional/fish-home-390.png) |
| Thư viện nghe chép | [1500 px](previews/professional/view-1500-listen.png) | [390 px](previews/professional/view-390-listen.png) |
| Luyện nghe chép | [1500 px](previews/professional/view-1500-listenActive.png) | [390 px](previews/professional/view-390-listenActive.png) |
| Từ vựng | [1500 px](previews/professional/view-1500-vocab.png) | [390 px](previews/professional/view-390-vocab.png) |
| Trò chơi | [1500 px](previews/professional/view-1500-games.png) | [390 px](previews/professional/view-390-games.png) |
| Ôn thẻ từ | [1500 px](previews/professional/view-1500-flash.png) | [390 px](previews/professional/view-390-flash.png) |

## Danh mục 141 khung tham chiếu

Một số khung dùng cùng đường dẫn. Bản điện thoại tự hiển thị khi chiều rộng không quá 600 px. Mục 141 là trang quy chuẩn thiết kế. Logo Study được giữ theo nhận diện của dự án.

| STT | Màn hình | Đường dẫn | Loại |
|---|---|---|---|
| 001 | [Trang chủ](http://127.0.0.1:5173/dashboard) | `/dashboard` | Trang ứng dụng |
| 002 | [Lộ trình cá nhân](http://127.0.0.1:5173/learning-path) | `/learning-path` | Giao diện học |
| 003 | [Khám phá bài học](http://127.0.0.1:5173/topics) | `/topics` | Trang ứng dụng |
| 004 | [Nghe chép chính tả](http://127.0.0.1:5173/dictation) | `/dictation` | Trang ứng dụng |
| 005 | [Shadowing](http://127.0.0.1:5173/shadowing) | `/shadowing` | Trang ứng dụng |
| 006 | [Giao tiếp hằng ngày](http://127.0.0.1:5173/topics/daily) | `/topics/daily` | Giao diện học |
| 007 | [Bài học cộng đồng](http://127.0.0.1:5173/community-lessons) | `/community-lessons` | Giao diện học |
| 008 | [Chọn cách luyện](http://127.0.0.1:5173/topics?dialog=mode) | `/topics?dialog=mode` | Hộp thoại |
| 009 | [Bộ lọc bài học](http://127.0.0.1:5173/topics?dialog=filter) | `/topics?dialog=filter` | Hộp thoại |
| 010 | [Tạo bài học](http://127.0.0.1:5173/topics?dialog=import) | `/topics?dialog=import` | Hộp thoại |
| 011 | [Đang tạo phụ đề](http://127.0.0.1:5173/topics?dialog=processing) | `/topics?dialog=processing` | Hộp thoại |
| 012 | [Phòng nghe chép](http://127.0.0.1:5173/lessons/dictation/coffee) | `/lessons/dictation/coffee` | Giao diện học |
| 013 | [Chữa câu nghe](http://127.0.0.1:5173/lessons/dictation/coffee/check) | `/lessons/dictation/coffee/check` | Giao diện học |
| 014 | [Nhại giọng nói](http://127.0.0.1:5173/lessons/shadowing/coffee) | `/lessons/shadowing/coffee` | Giao diện học |
| 015 | [Kết quả phát âm](http://127.0.0.1:5173/lessons/shadowing/coffee/feedback) | `/lessons/shadowing/coffee/feedback` | Giao diện học |
| 016 | [Kết quả bài học](http://127.0.0.1:5173/lessons/coffee/result) | `/lessons/coffee/result` | Giao diện học |
| 017 | [Kênh YouTube](http://127.0.0.1:5173/community-lessons/channels) | `/community-lessons/channels` | Giao diện học |
| 018 | [Everyday English](http://127.0.0.1:5173/community-lessons/channels/everyday) | `/community-lessons/channels/everyday` | Giao diện học |
| 019 | [Chủ đề cộng đồng](http://127.0.0.1:5173/community-lessons/tags) | `/community-lessons/tags` | Giao diện học |
| 020 | [Học tập & trường lớp](http://127.0.0.1:5173/community-lessons/tags/school) | `/community-lessons/tags/school` | Giao diện học |
| 021 | [Bài của tôi](http://127.0.0.1:5173/community-lessons/mine) | `/community-lessons/mine` | Giao diện học |
| 022 | [Sửa phụ đề](http://127.0.0.1:5173/my-lessons/coffee/edit) | `/my-lessons/coffee/edit` | Giao diện học |
| 023 | [Từ vựng](http://127.0.0.1:5173/vocabulary) | `/vocabulary` | Giao diện học |
| 024 | [Giao tiếp hằng ngày](http://127.0.0.1:5173/vocabulary/conversation) | `/vocabulary/conversation` | Giao diện học |
| 025 | [Sổ tay của tôi](http://127.0.0.1:5173/my-vocabulary) | `/my-vocabulary` | Giao diện học |
| 026 | [Bộ thẻ cộng đồng](http://127.0.0.1:5173/vocabulary/community) | `/vocabulary/community` | Giao diện học |
| 027 | [Từ điển Anh – Việt](http://127.0.0.1:5173/dictionary) | `/dictionary` | Giao diện học |
| 028 | [Thêm từ mới](http://127.0.0.1:5173/my-vocabulary?dialog=newWord) | `/my-vocabulary?dialog=newWord` | Hộp thoại |
| 029 | [Trung tâm ôn tập](http://127.0.0.1:5173/review) | `/review` | Giao diện học |
| 030 | [Học flashcard](http://127.0.0.1:5173/review/cards) | `/review/cards` | Giao diện học |
| 031 | [Mặt sau thẻ](http://127.0.0.1:5173/review/cards/back) | `/review/cards/back` | Giao diện học |
| 032 | [Giáo trình ngữ pháp](http://127.0.0.1:5173/grammar) | `/grammar` | Giao diện học |
| 033 | [Bài ngữ pháp](http://127.0.0.1:5173/grammar/subject-pronouns) | `/grammar/subject-pronouns` | Giao diện học |
| 034 | [Bài tập ngữ pháp](http://127.0.0.1:5173/grammar/subject-pronouns/practice) | `/grammar/subject-pronouns/practice` | Giao diện học |
| 035 | [Truyện song ngữ](http://127.0.0.1:5173/stories) | `/stories` | Giao diện học |
| 036 | [Podcast](http://127.0.0.1:5173/podcasts) | `/podcasts` | Giao diện học |
| 037 | [Đọc truyện](http://127.0.0.1:5173/stories/the-hidden-path) | `/stories/the-hidden-path` | Giao diện học |
| 038 | [Nghe podcast](http://127.0.0.1:5173/podcasts/pause) | `/podcasts/pause` | Giao diện học |
| 039 | [Nghe thụ động](http://127.0.0.1:5173/shorts) | `/shorts` | Giao diện học |
| 040 | [Luyện đọc hiểu](http://127.0.0.1:5173/reading) | `/reading` | Giao diện học |
| 041 | [Luyện viết](http://127.0.0.1:5173/writing) | `/writing` | Giao diện học |
| 042 | [Dịch đoạn văn](http://127.0.0.1:5173/writing/paragraph) | `/writing/paragraph` | Giao diện học |
| 043 | [TOEIC Writing](http://127.0.0.1:5173/writing/email) | `/writing/email` | Giao diện học |
| 044 | [IELTS Writing](http://127.0.0.1:5173/writing/ielts) | `/writing/ielts` | Giao diện học |
| 045 | [Dịch từng câu](http://127.0.0.1:5173/writing/translate) | `/writing/translate` | Giao diện học |
| 046 | [Ghép đoạn văn](http://127.0.0.1:5173/writing/paragraph/practice) | `/writing/paragraph/practice` | Giao diện học |
| 047 | [Reschedule a meeting](http://127.0.0.1:5173/writing/email/practice) | `/writing/email/practice` | Giao diện học |
| 048 | [Should exams be replaced?](http://127.0.0.1:5173/writing/ielts/practice) | `/writing/ielts/practice` | Giao diện học |
| 049 | [Đề viết của bạn](http://127.0.0.1:5173/writing/custom) | `/writing/custom` | Giao diện học |
| 050 | [Góp ý bài viết](http://127.0.0.1:5173/writing/result) | `/writing/result` | Giao diện học |
| 051 | [Kho đề TOEIC](http://127.0.0.1:5173/exams/toeic) | `/exams/toeic` | Giao diện học |
| 052 | [Bộ đề TOEIC](http://127.0.0.1:5173/exams/toeic/sets/2026) | `/exams/toeic/sets/2026` | Giao diện học |
| 053 | [Kho đề IELTS](http://127.0.0.1:5173/exams/ielts) | `/exams/ielts` | Giao diện học |
| 054 | [Bộ đề IELTS](http://127.0.0.1:5173/exams/ielts/sets/2026) | `/exams/ielts/sets/2026` | Giao diện học |
| 055 | [Cấu hình TOEIC](http://127.0.0.1:5173/exams/toeic/test-1) | `/exams/toeic/test-1` | Giao diện học |
| 056 | [Cấu hình IELTS Listening](http://127.0.0.1:5173/exams/ielts/test-1) | `/exams/ielts/test-1` | Giao diện học |
| 057 | [Cấu hình IELTS Reading](http://127.0.0.1:5173/exams/ielts/test-1/reading) | `/exams/ielts/test-1/reading` | Giao diện học |
| 058 | [Thi nghe](http://127.0.0.1:5173/exam/listening) | `/exam/listening` | Phòng thi |
| 059 | [Thi đọc](http://127.0.0.1:5173/exam/reading) | `/exam/reading` | Phòng thi |
| 060 | [Tạm dừng thi](http://127.0.0.1:5173/exam/listening?dialog=pause) | `/exam/listening?dialog=pause` | Hộp thoại |
| 061 | [Xác nhận nộp](http://127.0.0.1:5173/exam/listening?dialog=submit) | `/exam/listening?dialog=submit` | Hộp thoại |
| 062 | [Phân tích bài thi](http://127.0.0.1:5173/exams/results) | `/exams/results` | Giao diện học |
| 063 | [Đáp án và giải thích](http://127.0.0.1:5173/exams/results/review) | `/exams/results/review` | Giao diện học |
| 064 | [Trò chơi](http://127.0.0.1:5173/games) | `/games` | Giao diện học |
| 065 | [Đấu từ 1–1](http://127.0.0.1:5173/vocab-battle) | `/vocab-battle` | Giao diện học |
| 066 | [Đấu từ 1–1 • Lượt chơi](http://127.0.0.1:5173/vocab-battle/play) | `/vocab-battle/play` | Giao diện học |
| 067 | [Gõ từ • Lượt chơi](http://127.0.0.1:5173/vocabulary/typing-game) | `/vocabulary/typing-game` | Giao diện học |
| 068 | [Mưa từ • Lượt chơi](http://127.0.0.1:5173/vocabulary/word-rain) | `/vocabulary/word-rain` | Giao diện học |
| 069 | [Nghe chính tả • Lượt chơi](http://127.0.0.1:5173/vocabulary/spelling-bee) | `/vocabulary/spelling-bee` | Giao diện học |
| 070 | [Ném quả • Lượt chơi](http://127.0.0.1:5173/vocabulary/fruit-toss) | `/vocabulary/fruit-toss` | Giao diện học |
| 071 | [Ba làn • Lượt chơi](http://127.0.0.1:5173/vocabulary/sky-runner) | `/vocabulary/sky-runner` | Giao diện học |
| 072 | [Xây cầu • Lượt chơi](http://127.0.0.1:5173/vocabulary/bridge-builder) | `/vocabulary/bridge-builder` | Giao diện học |
| 073 | [Nối cặp • Lượt chơi](http://127.0.0.1:5173/vocabulary/word-match) | `/vocabulary/word-match` | Giao diện học |
| 074 | [Thiên thạch • Lượt chơi](http://127.0.0.1:5173/vocabulary/quiz-meteor) | `/vocabulary/quiz-meteor` | Giao diện học |
| 075 | [Đoán từ • Lượt chơi](http://127.0.0.1:5173/vocabulary/word-guess) | `/vocabulary/word-guess` | Giao diện học |
| 076 | [Bong bóng • Lượt chơi](http://127.0.0.1:5173/vocabulary/bubble-pop) | `/vocabulary/bubble-pop` | Giao diện học |
| 077 | [Kết quả trò chơi](http://127.0.0.1:5173/games?dialog=won) | `/games?dialog=won` | Hộp thoại |
| 078 | [Luyện nói cộng đồng](http://127.0.0.1:5173/practice-speaking) | `/practice-speaking` | Giao diện học |
| 079 | [Tạo phòng thoại](http://127.0.0.1:5173/practice-speaking?dialog=room) | `/practice-speaking?dialog=room` | Hộp thoại |
| 080 | [Quyền sử dụng mic](http://127.0.0.1:5173/practice-speaking?dialog=mic) | `/practice-speaking?dialog=mic` | Hộp thoại |
| 081 | [Đang ghép bạn](http://127.0.0.1:5173/practice-speaking?dialog=pair) | `/practice-speaking?dialog=pair` | Hộp thoại |
| 082 | [Cuộc gọi](http://127.0.0.1:5173/voice/room) | `/voice/room` | Giao diện học |
| 083 | [Bảng tin](http://127.0.0.1:5173/community) | `/community` | Giao diện học |
| 084 | [Chi tiết thảo luận](http://127.0.0.1:5173/community/post) | `/community/post` | Giao diện học |
| 085 | [Viết bài mới](http://127.0.0.1:5173/community?dialog=compose) | `/community?dialog=compose` | Hộp thoại |
| 086 | [Báo cáo và chặn](http://127.0.0.1:5173/community/post?dialog=report) | `/community/post?dialog=report` | Hộp thoại |
| 087 | [Tin nhắn](http://127.0.0.1:5173/chat) | `/chat` | Giao diện học |
| 088 | [Xếp hạng](http://127.0.0.1:5173/leaderboard) | `/leaderboard` | Giao diện học |
| 089 | [Mốc thưởng](http://127.0.0.1:5173/rewards) | `/rewards` | Giao diện học |
| 090 | [Cửa hàng](http://127.0.0.1:5173/shop) | `/shop` | Giao diện học |
| 091 | [Kho đồ](http://127.0.0.1:5173/shop/inventory) | `/shop/inventory` | Giao diện học |
| 092 | [Xác nhận đổi](http://127.0.0.1:5173/shop?dialog=buy) | `/shop?dialog=buy` | Hộp thoại |
| 093 | [Tiến bộ](http://127.0.0.1:5173/progress) | `/progress` | Giao diện học |
| 094 | [Lịch sử luyện tập](http://127.0.0.1:5173/history) | `/history` | Giao diện học |
| 095 | [Cài đặt](http://127.0.0.1:5173/settings) | `/settings` | Trang ứng dụng |
| 096 | [Tất cả tính năng](http://127.0.0.1:5173/menu) | `/menu` | Giao diện học |
| 097 | [Thông báo](http://127.0.0.1:5173/notify) | `/notify` | Giao diện học |
| 098 | [Hồ sơ cá nhân](http://127.0.0.1:5173/profile) | `/profile` | Trang ứng dụng |
| 099 | [Cài đặt bài học](http://127.0.0.1:5173/lessons/dictation/coffee?dialog=controls) | `/lessons/dictation/coffee?dialog=controls` | Hộp thoại |
| 100 | [Ghi chú cá nhân](http://127.0.0.1:5173/lessons/dictation/coffee?dialog=notes) | `/lessons/dictation/coffee?dialog=notes` | Hộp thoại |
| 101 | [Bình luận](http://127.0.0.1:5173/lessons/dictation/coffee?dialog=comments) | `/lessons/dictation/coffee?dialog=comments` | Hộp thoại |
| 102 | [Bảng giá](http://127.0.0.1:5173/pricing) | `/pricing` | Giao diện học |
| 103 | [Mã kích hoạt](http://127.0.0.1:5173/pricing?dialog=code) | `/pricing?dialog=code` | Hộp thoại |
| 104 | [Đơn hàng](http://127.0.0.1:5173/checkout) | `/checkout` | Giao diện học |
| 105 | [Hoàn tất thanh toán](http://127.0.0.1:5173/checkout?dialog=paid) | `/checkout?dialog=paid` | Hộp thoại |
| 106 | [Mời bạn học](http://127.0.0.1:5173/affiliate) | `/affiliate` | Giao diện học |
| 107 | [Trang giới thiệu](http://127.0.0.1:5173/) | `/` | Trang ứng dụng |
| 108 | [Đăng nhập](http://127.0.0.1:5173/login) | `/login` | Trang ứng dụng |
| 109 | [Tạo tài khoản](http://127.0.0.1:5173/register) | `/register` | Trang ứng dụng |
| 110 | [Kiểm tra email](http://127.0.0.1:5173/auth/otp) | `/auth/otp` | Trang công khai |
| 111 | [Thiết lập mục tiêu](http://127.0.0.1:5173/onboarding) | `/onboarding` | Trang ứng dụng |
| 112 | [Góc học tiếng Anh](http://127.0.0.1:5173/blog/blog) | `/blog/blog` | Trang công khai |
| 113 | [Phương pháp luyện nghe](http://127.0.0.1:5173/blog/category) | `/blog/category` | Trang công khai |
| 114 | [Nghe mỗi ngày từ đâu?](http://127.0.0.1:5173/blog/luyen-nghe) | `/blog/luyen-nghe` | Trang công khai |
| 115 | [Về Study English](http://127.0.0.1:5173/about-us) | `/about-us` | Trang công khai |
| 116 | [Ban biên tập](http://127.0.0.1:5173/authors) | `/authors` | Trang công khai |
| 117 | [Cố vấn chuyên môn](http://127.0.0.1:5173/about-us/advisors) | `/about-us/advisors` | Trang công khai |
| 118 | [Quyền riêng tư](http://127.0.0.1:5173/privacy-policy) | `/privacy-policy` | Trang công khai |
| 119 | [Điều khoản sử dụng](http://127.0.0.1:5173/terms-of-service) | `/terms-of-service` | Trang công khai |
| 120 | [Liên hệ](http://127.0.0.1:5173/contact-us) | `/contact-us` | Trang công khai |
| 121 | [Góp ý từ người học](http://127.0.0.1:5173/feedbacks) | `/feedbacks` | Giao diện học |
| 122 | [Viết đánh giá](http://127.0.0.1:5173/feedbacks?dialog=reviewForm) | `/feedbacks?dialog=reviewForm` | Hộp thoại |
| 123 | [Mobile  ·  Trang chủ](http://127.0.0.1:5173/dashboard) | `/dashboard` | Bố cục điện thoại |
| 124 | [Mobile  ·  Khám phá](http://127.0.0.1:5173/topics) | `/topics` | Bố cục điện thoại |
| 125 | [Mobile  ·  Nghe chép](http://127.0.0.1:5173/lessons/dictation/coffee) | `/lessons/dictation/coffee` | Bố cục điện thoại |
| 126 | [Mobile  ·  Nghe chép](http://127.0.0.1:5173/lessons/dictation/coffee/check) | `/lessons/dictation/coffee/check` | Bố cục điện thoại |
| 127 | [Mobile  ·  Shadowing](http://127.0.0.1:5173/lessons/shadowing/coffee) | `/lessons/shadowing/coffee` | Bố cục điện thoại |
| 128 | [Mobile  ·  Shadowing](http://127.0.0.1:5173/lessons/shadowing/coffee/feedback) | `/lessons/shadowing/coffee/feedback` | Bố cục điện thoại |
| 129 | [Mobile  ·  Ôn từ vựng](http://127.0.0.1:5173/review/cards) | `/review/cards` | Bố cục điện thoại |
| 130 | [Mobile  ·  Ôn từ vựng](http://127.0.0.1:5173/review/cards/back) | `/review/cards/back` | Bố cục điện thoại |
| 131 | [Mobile  ·  Luyện viết](http://127.0.0.1:5173/writing/paragraph/practice) | `/writing/paragraph/practice` | Bố cục điện thoại |
| 132 | [Mobile  ·  Gợi ý sửa câu](http://127.0.0.1:5173/writing/result) | `/writing/result` | Bố cục điện thoại |
| 133 | [Mobile  ·  TOEIC  ·  Part 5](http://127.0.0.1:5173/exam/reading) | `/exam/reading` | Bố cục điện thoại |
| 134 | [Mobile  ·  Giải thích đáp án](http://127.0.0.1:5173/exams/results/review) | `/exams/results/review` | Bố cục điện thoại |
| 135 | [Mobile  ·  Đọc song ngữ](http://127.0.0.1:5173/stories/the-hidden-path) | `/stories/the-hidden-path` | Bố cục điện thoại |
| 136 | [Mobile  ·  Kết nối](http://127.0.0.1:5173/community) | `/community` | Bố cục điện thoại |
| 137 | [Mobile  ·  Phòng luyện nói](http://127.0.0.1:5173/voice/room) | `/voice/room` | Bố cục điện thoại |
| 138 | [Mobile  ·  Minh Anh](http://127.0.0.1:5173/chat) | `/chat` | Bố cục điện thoại |
| 139 | [Mobile  ·  Cá nhân](http://127.0.0.1:5173/profile) | `/profile` | Bố cục điện thoại |
| 140 | [Mobile  ·  Lộ trình của tôi](http://127.0.0.1:5173/learning-path) | `/learning-path` | Bố cục điện thoại |
| 141 | [Màu sắc, chữ và thành phần](http://127.0.0.1:5173/design-system) | `/design-system` | Trang công khai |

