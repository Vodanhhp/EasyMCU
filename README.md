# EasyMCU

**EasyMCU** là công cụ trực quan hỗ trợ học tập và phát triển chương trình cho vi điều khiển. Giai đoạn đầu tập trung vào họ **8051**.

## Bản thử nghiệm hiện tại

- Giao diện tiếng Việt, responsive cho máy tính và điện thoại.
- Thư viện mẫu AT89S52, AT89S51, AT89C51.
- Kho dữ liệu JSON độc lập tại `data/8051-catalog.json`; giao diện tải danh mục và sơ đồ chân từ tệp này.
- Công cụ Quản lý kho dữ liệu MCU trên trình duyệt: tìm kiếm, thêm/sửa hồ sơ JSON, kiểm tra các trường chính và xuất catalog để cập nhật GitHub.
- Sơ đồ tham chiếu DIP-40 và tra cứu chức năng chân.
- Trình thiết kế chương trình bằng cách kéo thả hoặc nhấn thêm khối chức năng.
- Các khối khởi đầu: xuất tín hiệu, đảo trạng thái, delay, tạo xung, Timer, ngắt ngoài, vòng lặp và ghi chú.
- Sinh, sao chép và tải mã C dạng `.c`.

## Chạy thử

Ứng dụng tải kho dữ liệu bằng `fetch()`, vì vậy cần chạy qua máy chủ web, không mở trực tiếp `index.html` bằng đường dẫn `file://`.

Tại thư mục dự án, chạy:

```bash
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`.

## Triển khai GitHub Pages

Repository sử dụng GitHub Actions trong `.github/workflows/pages.yml`.

1. Vào **Settings → Pages** của repository.
2. Trong **Build and deployment → Source**, chọn **GitHub Actions**.
3. Push lên nhánh `main` hoặc chạy workflow thủ công tại tab **Actions**.

Địa chỉ dự kiến: `https://vodanhhp.github.io/EasyMCU/` (chỉ hoạt động sau khi Pages triển khai thành công).

## Kho dữ liệu

`data/8051-catalog.json` là nguồn dữ liệu chuẩn ban đầu cho danh mục linh kiện 8051, bao gồm thông số IC và sơ đồ chân DIP-40. Dữ liệu cần tiếp tục được đối chiếu datasheet chính hãng cho từng mã IC, biến thể và package trước khi dùng làm tham chiếu thiết kế phần cứng.

Mục tiêu dài hạn là tách kho dữ liệu chuẩn khỏi giao diện để có thể bổ sung, hiệu chỉnh và kiểm duyệt độc lập.

### Từ điển kỹ thuật dùng chung

- Dữ liệu từ điển: `data/dictionaries.json`; schema: `data/dictionary.schema.json`.
- Các nhóm ban đầu: loại package, ngoại vi MCU, chuẩn giao tiếp, nhóm chức năng chân, thuật ngữ kỹ thuật và tín hiệu/chân cơ bản của 8051.
- Mỗi mục dùng `id` ổn định dạng `snake_case`; tên hiển thị, tên tiếng Việt và bí danh phục vụ tra cứu có thể mở rộng mà không đổi ID.
- Đây là bộ thuật ngữ tham chiếu ban đầu, chưa thay thế datasheet và chưa khẳng định mọi MCU đều hỗ trợ các ngoại vi được liệt kê.

## Lưu ý kỹ thuật

- Mã C sinh ra là bản khởi tạo, chưa bảo đảm timing chính xác trên mọi compiler/clock.
- Khối Timer và interrupt hiện là placeholder, chưa tự động sinh đầy đủ cấu hình thanh ghi, ISR hoặc giá trị nạp.
- Delay phần mềm chỉ gần đúng; cần biên dịch và kiểm thử trên đúng chip, mạch và compiler trước khi nạp.
- Sơ đồ chân là tham chiếu DIP-40; chức năng phụ cần xác nhận theo datasheet đúng biến thể.
- AI được để dành cho giai đoạn sau; phiên bản đầu ưu tiên cấu hình có cấu trúc và sinh mã theo quy tắc.

## Roadmap dự kiến

1. Tiếp tục chuẩn hóa schema IC, package, pin, peripheral, timer, interrupt và datasheet.
2. Bổ sung công cụ tính Timer và cấu hình chân có kiểm tra xung đột.
3. Hoàn thiện mô hình khối lồng nhau và sinh mã C theo compiler mục tiêu.
4. Bổ sung nhiều biến thể 8051, sau đó mới mở rộng họ MCU khác.

## Chuẩn dữ liệu MCU dùng chung

- Trình quản lý MCU sử dụng danh mục chuẩn tại `data/dictionaries.json` để chọn loại package và ngoại vi; tên package cụ thể và thông số theo datasheet vẫn được lưu riêng trên từng hồ sơ.
- Danh sách ngoại vi trong biểu mẫu hỗ trợ thêm/xóa, chỉnh số lượng và giữ các thuộc tính mở rộng của từng ngoại vi khi lưu.
- Hợp đồng dữ liệu: `data/mcu.schema.json` (JSON Schema Draft 2020-12).
- Danh mục 8051: `data/8051-catalog.json`; giữ các trường cũ để giao diện prototype tiếp tục hoạt động.
- Mỗi thiết bị có các nhóm chuẩn: `identity`, `architecture`, `packages`, `memory`, `electrical`, `peripherals`, `documents`, `images` và `data_quality`.
- Pinout được liên kết với package qua `pinout_ref`; không mặc định mọi package có sơ đồ chân giống nhau.
- Đơn vị chuẩn: dung lượng byte, tần số Hz, kích thước mm, điện áp V.
- Thông tin chưa biết được bỏ trống thay vì suy đoán. Ảnh phải ghi rõ nguồn, model và package đã xác minh.
- Dữ liệu hiện đánh dấu `partially_verified`; cần đối chiếu datasheet chính hãng trước khi dùng thiết kế phần cứng.
- Họ MCU mới tạo catalog riêng nhưng tuân thủ cùng hợp đồng schema, không đưa logic riêng của hãng vào giao diện chung.


## Đọc sơ đồ Proteus (bản thử nghiệm)

EasyMCU hiện có trang **Đọc sơ đồ Proteus**. Bộ phân tích chạy cục bộ trên máy Windows; website không gửi tệp thiết kế lên máy chủ.

1. Tải mã nguồn repository về máy (Code → Download ZIP) hoặc dùng bản clone.
2. Cài Node.js 18.17 trở lên.
3. Mở `tools/proteus-agent` và chạy `start-proteus-agent.bat`.
4. Giữ cửa sổ bộ đọc đang chạy, mở website EasyMCU và chọn **Đọc Proteus**.
5. Chọn tệp `.pdsprj` và bấm **Phân tích sơ đồ**.

Bộ đọc thử nghiệm sử dụng parser định dạng Proteus 8 được chuyển từ dự án mã nguồn mở `Fretzzz/proteus-mcp` (MIT); thông tin giấy phép nằm trong `tools/proteus-agent`.

Đã có kiểm thử tự động trên project thực `8LED_ChopTat/8led.pdsprj` từ repository `Vodanhhp/Temp`: parser dựng được danh sách linh kiện, các chân, 100 dây, 23 junction và 50 net. Đây là kết quả thử nghiệm trên một mẫu; chưa có nghĩa là mọi phiên bản Proteus hay mọi dạng sơ đồ đều được hỗ trợ hoàn toàn.

Giới hạn hiện tại: chưa bung bus thành từng tín hiệu, chưa sửa ngược tệp Proteus và chưa điều khiển mô phỏng Proteus.
