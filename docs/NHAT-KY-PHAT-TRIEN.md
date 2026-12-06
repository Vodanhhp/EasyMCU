# Nhật ký phát triển EasyMCU

## 2026-12-06 — Sơ đồ đấu nối tham khảo xuyên suốt

### Quyết định đã chốt
- Sơ đồ đấu nối là công cụ tham khảo thường trực, truy cập được từ mọi lớp 1, 2, 3 và 4.
- Không biến hướng dẫn kết nối cơ bản thành checklist bắt buộc hoặc bảng cảnh báo lớn.
- Chỉ hiển thị lời nhắc ngắn, đúng ngữ cảnh (nguồn, GND, RESET, thạch anh, EA/VPP...).
- Có hai chế độ xem: sơ đồ chân kiểu datasheet và hình ảnh thực tế.
- Sơ đồ phải thay đổi theo MCU được chọn; các chân đang dùng trong chương trình được đánh dấu.
- Người dùng có thể mở/đóng sơ đồ bất cứ lúc nào mà không mất nội dung hoặc vị trí đang làm trong quy trình 4 lớp.
- Dữ liệu chân và hướng dẫn phải dựa trên đúng mã MCU, kiểu vỏ và datasheet; không tự khẳng định trạng thái đấu nối thực tế.

### Triển khai bước đầu
- Thêm nút nổi “Sơ đồ đấu nối” trên toàn bộ giao diện.
- Thêm cửa sổ tham khảo chung, lựa chọn MCU, chuyển Datasheet/Hình ảnh thực tế, xem thông tin chân và đánh dấu chân đang dùng.
- Bổ sung lời nhắc kết nối cơ bản ở dạng nhỏ gọn.
- Phạm vi hiện tại: họ 8051, package DIP-40 trong catalog.
- Cần kiểm thử trực tiếp trên trình duyệt sau khi GitHub Pages cập nhật; hình ảnh bên ngoài phụ thuộc khả năng truy cập URL nguồn.

## 2026-12-06 — Hiệu chỉnh sơ đồ datasheet và Lớp 2

### Phản hồi kiểm thử
- Người dùng chưa nhìn thấy sơ đồ sau lần triển khai trước; workflow GitHub Pages đã gặp lỗi ở bước deploy.
- Sơ đồ cần ở dạng datasheet, không cần chế độ hình ảnh thực tế.
- Lớp 2 chưa phân tích được bài tập có hai nút ON/OFF điều khiển một LED.

### Điều chỉnh
- Giữ duy nhất sơ đồ chân datasheet DIP-40; bỏ lựa chọn ảnh thực tế.
- Sửa bố cục IC để thân chip kéo dài đúng 20 hàng chân, thể hiện đúng thứ tự chân hai bên.
- Khi mở sơ đồ, đánh dấu cả chân ON, OFF và LED được gợi ý ở Lớp 2.
- Bổ sung nhận diện mẫu bài tập: hai nút ON/OFF và một LED.
- Lớp 2 trình bày chức năng đã hiểu, chân gợi ý có thể thay đổi, kiểu tác động nút nhấn và mức sáng LED.
- Kiểm tra không cho phép gán trùng chân cho ba chức năng.
- Lớp 3 hiển thị cấu hình đầu vào/đầu ra và ưu tiên OFF.
- Lớp 4 sinh mã C tương ứng: nhấn ON bật LED, nhấn OFF tắt LED, không nhấn thì giữ trạng thái; OFF được ưu tiên nếu nhấn đồng thời.
- Đã kiểm tra cú pháp JavaScript sau cập nhật.

### Còn cần kiểm thử
- Chờ GitHub Pages deploy thành công rồi xác nhận giao diện thực tế.
- Kiểm tra sơ đồ pin theo datasheet chính thức từng biến thể và kiểu vỏ trước khi mở rộng sang package khác.
- Mẫu phân tích ON/OFF hiện là bộ nhận diện theo mẫu; cần mở rộng dần cho các dạng bài tập khác.
