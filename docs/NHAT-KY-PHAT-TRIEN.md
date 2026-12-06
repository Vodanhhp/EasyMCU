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
