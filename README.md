# EasyMCU

**EasyMCU** là công cụ trực quan hỗ trợ học tập và phát triển chương trình cho vi điều khiển. Giai đoạn đầu tập trung vào họ **8051**.

## Bản thử nghiệm hiện tại

- Trang tổng quan và điều hướng tiếng Việt.
- Thư viện mẫu AT89S52, AT89S51, AT89C51.
- Sơ đồ chân tham chiếu DIP-40 và tra cứu chức năng chân.
- Trình thiết kế chương trình bằng cách kéo thả hoặc nhấn thêm khối chức năng.
- Các khối khởi đầu: xuất tín hiệu, đảo trạng thái, delay, tạo xung, Timer, ngắt ngoài, vòng lặp và ghi chú.
- Sinh, sao chép và tải mã C dạng `.c`.
- Giao diện responsive cho máy tính và điện thoại.

## Chạy thử

Đây là ứng dụng tĩnh, không cần cài đặt thư viện hoặc backend:

1. Mở `index.html` bằng trình duyệt; hoặc
2. Chạy máy chủ tĩnh tại thư mục dự án, ví dụ `python -m http.server 8000` rồi mở `http://localhost:8000`.

## Triển khai GitHub Pages

Repository sử dụng GitHub Actions trong `.github/workflows/pages.yml`. Trong GitHub, vào **Settings → Pages**, chọn **GitHub Actions** làm Build and deployment source. Sau đó workflow sẽ triển khai nội dung ở thư mục gốc khi có push lên `main`.

## Kho dữ liệu

`data/8051-catalog.json` là cấu trúc dữ liệu khởi đầu cho danh mục linh kiện 8051. Đây là dữ liệu mẫu để phát triển schema; cần đối chiếu datasheet chính hãng cho từng mã IC, biến thể và package trước khi dùng làm tham chiếu thiết kế phần cứng. Mục tiêu dài hạn là tách kho dữ liệu chuẩn khỏi giao diện để có thể bổ sung, hiệu chỉnh và kiểm duyệt độc lập.

## Lưu ý kỹ thuật

- Mã C sinh ra là bản khởi tạo, không đảm bảo timing chính xác trên mọi compiler/clock.
- Các khối Timer và interrupt hiện tạo ghi chú cấu hình, chưa tự động sinh đầy đủ ISR/reload calculation.
- Cần biên dịch và kiểm thử trên đúng chip, mạch và compiler trước khi nạp.
- AI được để dành cho giai đoạn sau; phiên bản đầu ưu tiên cấu hình có cấu trúc và sinh mã theo quy tắc.

## Roadmap dự kiến

1. Chuẩn hóa schema IC, package, pin, peripheral, timer, interrupt và datasheet.
2. Bổ sung công cụ tính Timer và cấu hình chân có kiểm tra xung đột.
3. Hoàn thiện mô hình khối lồng nhau và sinh mã C đúng theo compiler mục tiêu.
4. Bổ sung nhiều biến thể 8051, sau đó mới mở rộng họ MCU khác.
