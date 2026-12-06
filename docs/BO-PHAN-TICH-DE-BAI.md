# Bộ phân tích đề bài EasyMCU

## Mục tiêu
- Phân tích cục bộ bằng JavaScript, không gọi AI/API, không cần khóa bí mật và không phát sinh phí API.
- Tách riêng dữ kiện người dùng nói rõ, diễn giải/suy luận và thông tin chưa xác định.
- Không tự chọn MCU, chân, mức tác động hoặc thông số điện khi người dùng chưa cung cấp.
- Chỉ cho chuyển bước với mẫu chức năng mà bộ xử lý phần cứng hiện tại hỗ trợ.

## Thành phần
- `js/request-analyzer.js`: chuẩn hóa văn bản tiếng Việt và nhận diện ý định theo quy tắc.
- `data/request-vocabulary-vi.json`: từ/cụm từ đồng nghĩa để mở rộng nhận diện.
- `tests/request-analyzer-cases.json`: bộ câu đầu vào kiểm thử hồi quy.
- `index.html`: hiển thị kết quả theo nhóm: cách hiểu, dữ kiện rõ, nội dung cần xác nhận, cảnh báo.

## Phạm vi nhận diện ban đầu
- LED nhấp nháy.
- LED đầu ra đơn giản.
- Nhóm nút nhấn + LED (cần làm rõ quan hệ điều khiển).
- LED chạy qua lại (đã nhận diện ý định, nhưng chưa mở chuyển bước vì cấu hình phần cứng và sinh mã nhiều LED chưa hoàn thiện).

## Giới hạn đã biết
- Đây là bộ phân tích dựa trên từ điển và quy tắc, không phải mô hình hiểu ngôn ngữ tổng quát.
- Từ đồng nghĩa mới cần được bổ sung và kiểm thử.
- Các cụm từ có thể mơ hồ; kết quả suy luận phải được người dùng xác nhận.
- Nhận diện đúng ý định không đồng nghĩa sơ đồ điện hoặc mã nguồn đã được xác minh.
- Dữ liệu từ vựng hiện được nhúng trong bộ phân tích để hoạt động ổn định; tệp JSON là bộ dữ liệu quản trị/chuẩn hóa, cần đồng bộ khi mở rộng từ điển.

## Cách mở rộng
1. Thêm cụm từ vào từ điển.
2. Thêm quy tắc nhận diện có phạm vi rõ.
3. Thêm câu diễn đạt tương đương và câu gây nhiễu vào bộ kiểm thử.
4. Kiểm tra không làm hỏng các mẫu đã hỗ trợ.
5. Chỉ mở chuyển bước khi phần cứng, thuật toán và sinh mã tương ứng đã được triển khai.

## Kết quả kỳ vọng với bài 8 LED
Nhận diện 8 LED, Port 1, hành vi chạy tuần tự và đổi chiều. Đồng thời phải báo rõ các mục còn thiếu: thứ tự LED vật lý/chân, mức tác động, thời gian chuyển, cách xử lý LED ở hai đầu và việc lặp chu trình. Mẫu này hiện ở trạng thái nhận diện được nhưng chưa hỗ trợ cấu hình phần cứng/sinh mã hoàn chỉnh.
