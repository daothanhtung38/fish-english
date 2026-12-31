INSERT INTO grammar_point VALUES ('subject-pronouns', 'Subject pronouns', 'Đại từ chủ ngữ', 'A1', 1, 'Cơ bản', NULL);
INSERT INTO grammar_block VALUES ('subject-pronouns', 1, 'Quy tắc', 'Dùng I, you, he, she, it, we, they làm chủ ngữ trước động từ. Dùng we khi nhóm có cả người nói.', 'Anna and I are friends. We study together.');
INSERT INTO grammar_block VALUES ('subject-pronouns', 2, 'Ghi nhớ', 'Tránh lặp danh từ và đại từ cùng làm chủ ngữ.', 'My sister works here.');
INSERT INTO lesson_exercise VALUES ('subject-pronouns-1', 'subject-pronouns', NULL, 1, 'CHOICE', 'Anna and I go to the library. ___ go every Friday.', '[{"id":"o2","label":"We"},{"id":"o3","label":"They"},{"id":"o1","label":"It"}]', 'o2', 'Anna and I bao gồm cả người nói nên dùng We.');
INSERT INTO lesson_exercise VALUES ('subject-pronouns-2', 'subject-pronouns', NULL, 2, 'FILL', 'Tom is at home. ___ is cooking.', '[]', 'He', 'Tom là một người nam, thay tên bằng he.');
INSERT INTO lesson_exercise VALUES ('subject-pronouns-3', 'subject-pronouns', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"My"},{"id":"o1","label":"sister"},{"id":"o2","label":"works"},{"id":"o3","label":"here"}]', 'o4,o1,o2,o3', 'My sister works here. Tránh lặp danh từ và đại từ cùng làm chủ ngữ.');
INSERT INTO grammar_point VALUES ('past-simple', 'Past simple', 'Thì quá khứ đơn', 'A2', 2, 'TOEIC', 'subject-pronouns');
INSERT INTO grammar_block VALUES ('past-simple', 1, 'Quy tắc', 'Dùng quá khứ đơn cho sự việc đã kết thúc. Thêm -ed vào động từ thường hoặc tra dạng bất quy tắc.', 'She found a path yesterday.');
INSERT INTO grammar_block VALUES ('past-simple', 2, 'Ghi nhớ', 'Sau did hoặc didn’t, đưa động từ về nguyên mẫu.', 'Did she find the station?');
INSERT INTO lesson_exercise VALUES ('past-simple-1', 'past-simple', NULL, 1, 'CHOICE', 'She ___ a wooden door last night.', '[{"id":"o2","label":"saw"},{"id":"o3","label":"sees"},{"id":"o1","label":"see"}]', 'o2', 'Last night chỉ thời điểm đã qua. Quá khứ của see là saw.');
INSERT INTO lesson_exercise VALUES ('past-simple-2', 'past-simple', NULL, 2, 'FILL', 'Did they ___ (visit) London?', '[]', 'visit', 'Sau did dùng nguyên mẫu visit.');
INSERT INTO lesson_exercise VALUES ('past-simple-3', 'past-simple', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"Did"},{"id":"o5","label":"she"},{"id":"o1","label":"find"},{"id":"o2","label":"the"},{"id":"o3","label":"station"}]', 'o4,o5,o1,o2,o3', 'Did she find the station? Sau did hoặc didn’t, đưa động từ về nguyên mẫu.');
INSERT INTO grammar_point VALUES ('present-perfect', 'Present perfect', 'Thì hiện tại hoàn thành', 'B1', 3, 'TOEIC', 'past-simple');
INSERT INTO grammar_block VALUES ('present-perfect', 1, 'Quy tắc', 'Dùng have hoặc has với quá khứ phân từ để nối sự kiện trong quá khứ với hiện tại.', 'I have lived here since 2020.');
INSERT INTO grammar_block VALUES ('present-perfect', 2, 'Ghi nhớ', 'Dùng since cho mốc bắt đầu và for cho một khoảng thời gian.', 'We have waited for an hour.');
INSERT INTO lesson_exercise VALUES ('present-perfect-1', 'present-perfect', NULL, 1, 'CHOICE', 'She has worked here ___ May.', '[{"id":"o2","label":"since"},{"id":"o3","label":"for"},{"id":"o1","label":"during"}]', 'o2', 'May là mốc bắt đầu nên dùng since.');
INSERT INTO lesson_exercise VALUES ('present-perfect-2', 'present-perfect', NULL, 2, 'FILL', 'I have ___ (write) two emails today.', '[]', 'written', 'Quá khứ phân từ của write là written.');
INSERT INTO lesson_exercise VALUES ('present-perfect-3', 'present-perfect', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"We"},{"id":"o5","label":"have"},{"id":"o6","label":"waited"},{"id":"o1","label":"for"},{"id":"o2","label":"an"},{"id":"o3","label":"hour"}]', 'o4,o5,o6,o1,o2,o3', 'We have waited for an hour. Dùng since cho mốc bắt đầu và for cho một khoảng thời gian.');
INSERT INTO grammar_point VALUES ('conditionals', 'Second conditional', 'Điều kiện loại hai', 'B2', 4, 'IELTS', 'present-perfect');
INSERT INTO grammar_block VALUES ('conditionals', 1, 'Quy tắc', 'Dùng if + quá khứ đơn và would + động từ nguyên mẫu để hình dung một tình huống khó xảy ra ở hiện tại.', 'If I knew, I would tell you.');
INSERT INTO grammar_block VALUES ('conditionals', 2, 'Ghi nhớ', 'Trong lời khuyên giả định trang trọng, có thể dùng were với mọi ngôi.', 'If I were you, I would wait.');
INSERT INTO lesson_exercise VALUES ('conditionals-1', 'conditionals', NULL, 1, 'CHOICE', 'If I had more time, I ___ travel.', '[{"id":"o2","label":"would"},{"id":"o3","label":"will"},{"id":"o1","label":"have"}]', 'o2', 'Had nêu giả định ở hiện tại, vế kết quả dùng would.');
INSERT INTO lesson_exercise VALUES ('conditionals-2', 'conditionals', NULL, 2, 'FILL', 'If she ___ (know) the answer, she would tell us.', '[]', 'knew', 'Know chuyển thành knew trong mệnh đề if.');
INSERT INTO lesson_exercise VALUES ('conditionals-3', 'conditionals', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"If"},{"id":"o5","label":"I"},{"id":"o6","label":"were"},{"id":"o7","label":"you,"},{"id":"o1","label":"I"},{"id":"o2","label":"would"},{"id":"o3","label":"wait"}]', 'o4,o5,o6,o7,o1,o2,o3', 'If I were you, I would wait. Trong lời khuyên giả định trang trọng, có thể dùng were với mọi ngôi.');
INSERT INTO grammar_point VALUES ('inversion', 'Negative inversion', 'Đảo ngữ với trạng từ phủ định', 'C1', 5, 'IELTS', 'conditionals');
INSERT INTO grammar_block VALUES ('inversion', 1, 'Quy tắc', 'Khi đưa rarely, never hoặc seldom lên đầu để nhấn mạnh, đảo trợ động từ lên trước chủ ngữ.', 'Never have I seen such a view.');
INSERT INTO grammar_block VALUES ('inversion', 2, 'Ghi nhớ', 'Nếu câu chưa có trợ động từ, dùng do, does hoặc did và động từ nguyên mẫu.', 'Seldom does he complain.');
INSERT INTO lesson_exercise VALUES ('inversion-1', 'inversion', NULL, 1, 'CHOICE', 'Rarely ___ we get a chance like this.', '[{"id":"o2","label":"do"},{"id":"o3","label":"are"},{"id":"o1","label":"have"}]', 'o2', 'Get ở hiện tại đơn với we cần do khi đảo ngữ.');
INSERT INTO lesson_exercise VALUES ('inversion-2', 'inversion', NULL, 2, 'FILL', 'Never ___ I heard such a story. (have)', '[]', 'have', 'Đưa have của hiện tại hoàn thành lên trước I.');
INSERT INTO lesson_exercise VALUES ('inversion-3', 'inversion', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"Seldom"},{"id":"o1","label":"does"},{"id":"o2","label":"he"},{"id":"o3","label":"complain"}]', 'o4,o1,o2,o3', 'Seldom does he complain. Nếu câu chưa có trợ động từ, dùng do, does hoặc did và động từ nguyên mẫu.');
INSERT INTO grammar_point VALUES ('concession', 'Concessive clauses', 'Mệnh đề nhượng bộ nâng cao', 'C2', 6, 'IELTS', 'inversion');
INSERT INTO grammar_block VALUES ('concession', 1, 'Quy tắc', 'Đưa tính từ lên trước as hoặc though rồi thêm chủ ngữ và động từ để thừa nhận một điều trái với kết quả.', 'Difficult as it was, we finished on time.');
INSERT INTO grammar_block VALUES ('concession', 2, 'Ghi nhớ', 'Khi đưa danh từ đếm được số ít lên đầu cấu trúc này, thường bỏ mạo từ.', 'Child though he was, he understood.');
INSERT INTO lesson_exercise VALUES ('concession-1', 'concession', NULL, 1, 'CHOICE', 'Unlikely ___ it seems, the plan worked.', '[{"id":"o2","label":"as"},{"id":"o3","label":"despite"},{"id":"o1","label":"although"}]', 'o2', 'Khi unlikely đứng đầu trong cấu trúc đảo, dùng as hoặc though.');
INSERT INTO lesson_exercise VALUES ('concession-2', 'concession', NULL, 2, 'FILL', 'Child ___ he was, he spoke with confidence. (though)', '[]', 'though', 'Though nối phần nhượng bộ với chủ ngữ he.');
INSERT INTO lesson_exercise VALUES ('concession-3', 'concession', NULL, 3, 'ORDER', 'Sắp xếp các từ thành câu như ví dụ thứ hai.', '[{"id":"o4","label":"Child"},{"id":"o5","label":"though"},{"id":"o6","label":"he"},{"id":"o1","label":"was,"},{"id":"o2","label":"he"},{"id":"o3","label":"understood"}]', 'o4,o5,o6,o1,o2,o3', 'Child though he was, he understood. Khi đưa danh từ đếm được số ít lên đầu cấu trúc này, thường bỏ mạo từ.');
UPDATE grammar_point SET related='past-simple' WHERE slug='subject-pronouns';
INSERT INTO lesson_exercise VALUES ('subject-pronouns-4', 'subject-pronouns', NULL, 4, 'ERROR', 'Chọn từ thừa trong “My sister she works here.”', '[{"id":"o1","label":"she"},{"id":"o2","label":"sister"},{"id":"o3","label":"works"},{"id":"o4","label":"here"}]', 'o1', 'My sister đã là chủ ngữ nên bỏ she.');
INSERT INTO reading_channel VALUES ('corner', 'Story Corner', 'Truyện ngắn và những bất ngờ thường ngày.', 'woods');
INSERT INTO reading_channel VALUES ('everyday', 'Everyday English', 'Chuyện đời thường qua các đoạn nghe ngắn.', 'coffee');
INSERT INTO reading_channel VALUES ('mindful', 'Mindful Talks', 'Luyện nghe, suy ngẫm về giao tiếp.', 'p3');
INSERT INTO reading_work VALUES ('the-hidden-path', 'corner', 'STORY', 'The hidden path', 'A2', 'woods', 'past-simple');
INSERT INTO reading_edition VALUES ('the-hidden-path-v1', 'the-hidden-path', 1, 'the-hidden-path.wav', 26600, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v1', 1, 0, 5590, 'On her way home, Anna found a narrow path behind the station.', 'Khi về nhà, Anna thấy một lối nhỏ sau ga tàu.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v1', 2, 5590, 11690, 'The path led into the forest. She heard music in the distance.', 'Lối mòn dẫn vào rừng. Cô nghe tiếng nhạc từ xa.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v1', 3, 11690, 16485, 'At the end of the path, she saw a little wooden door.', 'Cuối con đường, cô nhìn thấy một cánh cửa gỗ nhỏ.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v1', 4, 16485, 22625, 'Anna knocked twice. Her grandfather opened the door with a smile.', 'Anna gõ cửa hai lần. Ông cô mỉm cười mở cửa.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v1', 5, 22625, 26600, 'He was fixing an old piano for her birthday.', 'Ông đang sửa một cây đàn piano cũ để tặng cô nhân dịp sinh nhật.');
INSERT INTO lesson_exercise VALUES ('the-hidden-path-v1-1', NULL, 'the-hidden-path-v1', 1, 'CHOICE', 'Where did Anna find the path?', '[{"id":"o2","label":"Behind the station"},{"id":"o3","label":"Near her school"},{"id":"o1","label":"By a river"}]', 'o2', 'Câu đầu có cụm “behind the station” chỉ vị trí lối mòn.');
INSERT INTO reading_edition VALUES ('the-hidden-path-v2', 'the-hidden-path', 2, 'the-hidden-path.wav', 26600, '2026-01-02 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v2', 1, 0, 5590, 'On her way home, Anna found a narrow path behind the station.', 'Trên đường về nhà, Anna tìm thấy một lối mòn hẹp sau nhà ga.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v2', 2, 5590, 11690, 'The path led into the forest. She heard music in the distance.', 'Lối mòn dẫn vào rừng. Cô nghe tiếng nhạc từ xa.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v2', 3, 11690, 16485, 'At the end of the path, she saw a little wooden door.', 'Cuối con đường, cô nhìn thấy một cánh cửa gỗ nhỏ.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v2', 4, 16485, 22625, 'Anna knocked twice. Her grandfather opened the door with a smile.', 'Anna gõ cửa hai lần. Ông cô mỉm cười mở cửa.');
INSERT INTO reading_paragraph VALUES ('the-hidden-path-v2', 5, 22625, 26600, 'He was fixing an old piano for her birthday.', 'Ông đang sửa một cây đàn piano cũ để tặng cô nhân dịp sinh nhật.');
INSERT INTO lesson_exercise VALUES ('the-hidden-path-v2-1', NULL, 'the-hidden-path-v2', 1, 'CHOICE', 'Where did Anna find the path?', '[{"id":"o2","label":"Behind the station"},{"id":"o3","label":"Near her school"},{"id":"o1","label":"By a river"}]', 'o2', 'Câu đầu có cụm “behind the station” chỉ vị trí lối mòn.');
INSERT INTO reading_work VALUES ('city-library', 'corner', 'STORY', 'A different kind of library', 'B1', 'library', 'present-perfect');
INSERT INTO reading_edition VALUES ('city-library-v1', 'city-library', 1, 'city-library.wav', 22415, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('city-library-v1', 1, 0, 4940, 'Our local library has changed a lot since I was a child.', 'Thư viện địa phương đã thay đổi nhiều từ khi tôi còn nhỏ.');
INSERT INTO reading_paragraph VALUES ('city-library-v1', 2, 4940, 11180, 'The old newspaper room is now a studio where anyone can record a podcast.', 'Phòng báo cũ giờ là nơi ai cũng có thể thu podcast.');
INSERT INTO reading_paragraph VALUES ('city-library-v1', 3, 11180, 17255, 'On Saturdays, volunteers show beginners how to use the microphones.', 'Thứ Bảy hằng tuần, tình nguyện viên hướng dẫn người mới dùng micro.');
INSERT INTO reading_paragraph VALUES ('city-library-v1', 4, 17255, 22415, 'My neighbour and I have already made three episodes about our street.', 'Tôi và hàng xóm đã làm ba tập kể về khu phố của mình.');
INSERT INTO lesson_exercise VALUES ('city-library-v1-1', NULL, 'city-library-v1', 1, 'CHOICE', 'What can visitors do in the studio?', '[{"id":"o2","label":"Record a podcast"},{"id":"o3","label":"Repair a watch"},{"id":"o1","label":"Buy a microphone"}]', 'o2', 'Phòng báo cũ được đổi thành phòng thu podcast.');
INSERT INTO reading_work VALUES ('last-train', 'corner', 'STORY', 'The last train home', 'A1', 'train', 'subject-pronouns');
INSERT INTO reading_edition VALUES ('last-train-v1', 'last-train', 1, 'last-train.wav', 17355, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('last-train-v1', 1, 0, 4475, 'Leo is at the station. It is late.', 'Leo đang ở nhà ga. Trời đã muộn.');
INSERT INTO reading_paragraph VALUES ('last-train-v1', 2, 4475, 9145, 'His train is here, but he cannot find his bag.', 'Tàu đã đến nhưng cậu không tìm thấy túi.');
INSERT INTO reading_paragraph VALUES ('last-train-v1', 3, 9145, 14090, 'A girl runs to him. She has his blue bag.', 'Một cô bé chạy đến. Cô bé cầm chiếc túi xanh của cậu.');
INSERT INTO reading_paragraph VALUES ('last-train-v1', 4, 14090, 17355, 'He thanks her and gets on the train.', 'Cậu cảm ơn cô bé rồi lên tàu.');
INSERT INTO lesson_exercise VALUES ('last-train-v1-1', NULL, 'last-train-v1', 1, 'CHOICE', 'Who brings the bag?', '[{"id":"o2","label":"A girl"},{"id":"o3","label":"A driver"},{"id":"o1","label":"His father"}]', 'o2', 'She chỉ cô bé vừa chạy tới chỗ Leo.');
INSERT INTO reading_work VALUES ('pause', 'mindful', 'PODCAST', 'The power of a pause', 'B2', 'p3', 'conditionals');
INSERT INTO reading_edition VALUES ('pause-v1', 'pause', 1, 'pause.wav', 24216, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('pause-v1', 1, 0, 6096, 'Welcome back. Have you ever rushed to fill a silence in a conversation?', 'Chào mừng bạn trở lại. Bạn từng vội vã lấp khoảng lặng khi nói chuyện chưa?');
INSERT INTO reading_paragraph VALUES ('pause-v1', 2, 6096, 11759, 'If I answered every question immediately, I would miss half the details.', 'Nếu trả lời ngay mọi câu hỏi, tôi sẽ bỏ sót một nửa chi tiết.');
INSERT INTO reading_paragraph VALUES ('pause-v1', 3, 11759, 17578, 'A short pause gives me a moment to consider what the other person really means.', 'Một khoảng dừng ngắn cho tôi thời gian để hiểu ý người kia.');
INSERT INTO reading_paragraph VALUES ('pause-v1', 4, 17578, 24216, 'Try taking one slow breath before your next reply. Notice what changes.', 'Hãy thử hít một hơi chậm trước câu trả lời tiếp theo và để ý sự thay đổi.');
INSERT INTO lesson_exercise VALUES ('pause-v1-1', NULL, 'pause-v1', 1, 'CHOICE', 'What does the speaker suggest?', '[{"id":"o2","label":"Take a slow breath"},{"id":"o3","label":"Speak faster"},{"id":"o1","label":"Ask more questions"}]', 'o2', 'Ở cuối tập, người nói đề nghị hít chậm trước khi đáp.');
INSERT INTO reading_work VALUES ('coffee', 'everyday', 'PODCAST', 'How coffee travels', 'B1', 'coffee', 'present-perfect');
INSERT INTO reading_edition VALUES ('coffee-v1', 'coffee', 1, 'coffee.wav', 19669, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('coffee-v1', 1, 0, 5379, 'Before you take a sip, think about the journey of a coffee bean.', 'Trước khi nhấp một ngụm, hãy nghĩ về hành trình của hạt cà phê.');
INSERT INTO reading_paragraph VALUES ('coffee-v1', 2, 5379, 9387, 'It starts as a small red fruit on a hillside.', 'Ban đầu, nó là một quả đỏ nhỏ trên sườn đồi.');
INSERT INTO reading_paragraph VALUES ('coffee-v1', 3, 9387, 13685, 'Farmers pick the fruit and dry the beans in the sun.', 'Nông dân hái quả và phơi hạt dưới nắng.');
INSERT INTO reading_paragraph VALUES ('coffee-v1', 4, 13685, 19669, 'By the time you order a cup, the beans have travelled thousands of miles.', 'Đến lúc bạn gọi một tách, hạt cà phê đã đi hàng nghìn dặm.');
INSERT INTO lesson_exercise VALUES ('coffee-v1-1', NULL, 'coffee-v1', 1, 'CHOICE', 'How do farmers dry the beans?', '[{"id":"o2","label":"In the sun"},{"id":"o3","label":"In a fridge"},{"id":"o1","label":"In a pan"}]', 'o2', 'Cụm “in the sun” nghĩa là dưới ánh nắng.');
INSERT INTO reading_work VALUES ('friends', 'everyday', 'PODCAST', 'Making new friends', 'A2', 'friends', 'past-simple');
INSERT INTO reading_edition VALUES ('friends-v1', 'friends', 1, 'friends.wav', 22950, '2026-01-01 00:00:00+00', NULL);
INSERT INTO reading_paragraph VALUES ('friends-v1', 1, 0, 7070, 'Last week, I joined a new class. I sat next to a quiet student.', 'Tuần trước tôi tham gia lớp mới. Tôi ngồi cạnh một bạn ít nói.');
INSERT INTO reading_paragraph VALUES ('friends-v1', 2, 7070, 12970, 'I asked about the book on his desk. It was a travel guide.', 'Tôi hỏi về cuốn sách trên bàn bạn ấy. Đó là sách du lịch.');
INSERT INTO reading_paragraph VALUES ('friends-v1', 3, 12970, 17975, 'We talked about our favourite cities until the teacher came in.', 'Chúng tôi nói về những thành phố yêu thích đến khi giáo viên bước vào.');
INSERT INTO reading_paragraph VALUES ('friends-v1', 4, 17975, 22950, 'Sometimes a simple question is enough to start a friendship.', 'Đôi khi một câu hỏi đơn giản là đủ để bắt đầu một tình bạn.');
INSERT INTO lesson_exercise VALUES ('friends-v1-1', NULL, 'friends-v1', 1, 'CHOICE', 'What started the conversation?', '[{"id":"o2","label":"A book"},{"id":"o3","label":"A song"},{"id":"o1","label":"A teacher"}]', 'o2', 'Người kể chủ động hỏi về cuốn sách du lịch.');
INSERT INTO editorial_contributor VALUES ('fish', 'Ban biên tập Fish English', 'EDITOR', 'Thiết kế các bài luyện nghe, chọn chủ đề đời sống và biên soạn phần dịch song ngữ.');
INSERT INTO editorial_contributor VALUES ('advisors', 'Nhóm cố vấn chuyên môn', 'ADVISOR', 'Rà soát cách dùng từ, độ khó theo CEFR và lời giải trong từng bài tập.');
INSERT INTO editorial_article VALUES ('luyen-nghe', 1, 'vi', 'Nghe mỗi ngày từ đâu?', 'Phương pháp luyện nghe', 'fish', 'Một đoạn ngắn bạn muốn nghe lại thường hữu ích hơn một danh sách dài. Hãy bắt đầu bằng một câu chuyện quen thuộc, chẳng hạn cuộc trò chuyện về tách cà phê buổi sáng.

Lượt đầu, tắt bản dịch và nghe trọn đoạn. Thử tóm tắt bằng một câu tiếng Việt. Ở lượt thứ hai, dừng tại chỗ bạn lỡ mất một từ và viết lại âm mình nghe được.

Mở bản dịch để kiểm tra ý. Sau cùng, quay về tốc độ 1× và nghe lại liền mạch. Ngày mai hãy thử kể lại câu chuyện trước khi mở bài mới.', 'PUBLIC', 'RELEASED', '2026-01-05 07:00:00+00', NULL);
INSERT INTO editorial_article VALUES ('doc-truyen', 1, 'vi', 'Cách học ngữ pháp qua truyện', 'Đọc song ngữ', 'advisors', 'Trong The hidden path, hãy tìm ba động từ kể lại hành động của Anna. Bạn sẽ gặp found, heard và saw. Cả ba đều là động từ bất quy tắc.

Đổi bối cảnh thành một ngày bình thường. Viết lại câu đầu bằng hiện tại đơn, rồi so sánh động từ khi chủ ngữ là Anna và khi chủ ngữ là I.

Cuối cùng, tự đặt câu hỏi Did Anna find a path? Hãy chú ý cách find trở lại dạng nguyên mẫu sau did.', 'PUBLIC', 'RELEASED', '2026-01-04 07:00:00+00', NULL);
INSERT INTO editorial_article VALUES ('nghe-podcast', 1, 'vi', 'Một tuần học với podcast', 'Phương pháp luyện nghe', 'fish', 'Ngày đầu tuần, chọn một tập và ghi lại câu khiến bạn tò mò nhất. Ngày thứ hai, thử nói nhại theo người kể và đánh dấu chỗ họ ngừng lấy hơi.

Giữa tuần, chuyển sang chế độ chỉ đọc để đoán trọng âm trước khi bật lại âm thanh. Cuối tuần, kể nội dung cho một người bạn bằng ba câu của chính bạn.', 'PUBLIC', 'RELEASED', '2026-01-03 07:00:00+00', NULL);
INSERT INTO editorial_article VALUES ('ghi-nho', 1, 'vi', 'Ghi nhớ từ theo ngữ cảnh', 'Từ vựng', 'advisors', 'Hãy lưu cả cụm take a breath thay vì chỉ lưu breath. Hình dung một khoảnh khắc bạn cần bình tĩnh lại trước khi trả lời.

Đặt câu của riêng bạn, rồi mở lại đoạn nghe gốc để so sánh. Nếu quên một từ, dùng tình huống để gợi nhớ trước khi xem lại mặt sau của thẻ.', 'MEMBERS', 'RELEASED', '2026-01-02 07:00:00+00', NULL);
INSERT INTO editorial_faq VALUES (1, 'Tôi có thể đọc khi chưa đăng nhập không?', 'Bạn có thể xem các bài viết công khai. Hãy đăng nhập để lưu vị trí trong truyện và kết quả bài tập.');
INSERT INTO editorial_faq VALUES (2, 'Có thể tắt bản dịch khi luyện nghe không?', 'Trong trình đọc, chọn Ẩn bản dịch. Chọn Chỉ đọc nếu bạn muốn tạm tắt âm thanh.');
