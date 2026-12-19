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

## 2026-12-06 — Cửa sổ thiết kế nổi và sơ đồ cập nhật trực tiếp

### Thay đổi giao diện
- Chuyển khu vực quy trình bốn lớp thành một cửa sổ làm việc nổi, cố định trong quá trình thiết kế.
- Các bước 1–4 thay nội dung ngay trong cùng cửa sổ; không điều hướng sang trang thiết kế riêng.
- Thêm thanh tiến trình bốn bước: Đề bài, Phần cứng, Thuật toán, Mã nguồn.
- Bước 1 tiếp tục là biểu mẫu nhập đề bài dạng chữ; người dùng phân tích, sửa và chỉ xác nhận mới chuyển sang bước 2.
- Đưa lựa chọn MCU và tần số thạch anh vào bước cấu hình phần cứng, không đặt ở bước nhập đề bài.
- Giữ nguyên mô hình dữ liệu và các bước sinh mã hiện có trong phạm vi chỉnh giao diện này.

### Sơ đồ phần cứng
- Bổ sung khu vực sơ đồ nguyên lý ngay trong bước 2.
- Với cấu hình hai nút ON/OFF và một LED, sơ đồ cập nhật khi đổi chân, mức tác động nút nhấn (LOW/HIGH) hoặc mức sáng LED (HIGH/LOW).
- Với cấu hình đầu ra đơn, hiển thị sơ đồ tải LED tham chiếu theo mức logic đã chọn.
- Sơ đồ đang là mô hình nguyên lý minh họa; giá trị điện trở, dòng tải và khả năng điện của chân MCU vẫn cần đối chiếu datasheet/tính toán trước khi lắp mạch.

### Giới hạn cần tiếp tục phát triển
- Bộ phân tích đề bài hiện vẫn là bộ quy tắc cục bộ và chỉ nhận diện được một số mẫu đơn giản; chưa phải AI và chưa phải bộ phân tích ngôn ngữ tổng quát.
- Thư viện linh kiện độc lập, cấu hình nhiều đối tượng linh kiện tùy ý và mô hình netlist tổng quát chưa hoàn thành.
- Cần kiểm tra trực tiếp trên GitHub Pages, kiểm tra responsive, kiểm thử từng lựa chọn HIGH/LOW và xác minh sơ đồ với nguyên lý điện chuẩn trước khi coi là hoàn tất.

## 2026-12-06 — Xây dựng bộ phân tích đề bài cục bộ

### Đã thực hiện
- Thêm `js/request-analyzer.js`: chuẩn hóa tiếng Việt và nhận diện ý định theo từ điển/quy tắc, không gọi API.
- Thêm `data/request-vocabulary-vi.json` và bộ câu kiểm thử `tests/request-analyzer-cases.json`.
- Tích hợp kết quả phân tích vào Cửa sổ 1, tách thông tin nêu rõ, diễn giải, nội dung cần xác nhận và cảnh báo.
- Đề bài 8 LED chạy đảo chiều được nhận diện thành `led_ping_pong`; hiện chưa cho chuyển bước vì phần cấu hình phần cứng và sinh mã nhiều LED chưa hoàn thiện.
- Ghi rõ giới hạn: đây là bộ nhận diện theo quy tắc, không phải AI và không hiểu mọi cách diễn đạt.

### Chưa thực hiện
- Chưa xây dựng giao diện quản trị từ điển.
- Chưa triển khai cấu hình nhiều LED và ánh xạ thứ tự vật lý sang chân MCU.
- Chưa có bộ chạy tự động các ca kiểm thử trên GitHub Actions.

## 2026-12-06 — Điều chỉnh định hướng bộ phân tích: ưu tiên AI API (TẠM DỪNG)

### Vấn đề ghi nhận
- Khi thử trên website, bộ phân tích hiện tại nhận diện được một số mẫu liên quan đến LED đơn/LED chạy nhưng không nhận ra được đề bài thuộc nhóm khác, ví dụ LED 7 đoạn.
- Cách mở rộng bằng cách liên tục thêm từ khóa, từ điển và các nhánh quy tắc thủ công sẽ tốn nhiều công sức, khó bao phủ các cách diễn đạt tự nhiên và dễ trở thành hệ thống chắp vá.

### Quyết định định hướng
- Ưu tiên nghiên cứu phương án dùng mô hình AI thông qua API để phân tích đề bài tiếng Việt.
- AI chịu trách nhiệm hiểu ngôn ngữ tự nhiên, nhận diện mục tiêu/chức năng, trích xuất thông tin đã nêu, phân biệt giả định và dữ liệu còn thiếu, đồng thời tạo câu hỏi làm rõ.
- AI trả kết quả theo cấu trúc dữ liệu thống nhất (dự kiến JSON/schema), không tự ý quyết định các thông số phần cứng chưa được người dùng xác nhận.
- EasyMCU vẫn giữ kho dữ liệu kỹ thuật chuẩn về MCU, linh kiện, pinout, giới hạn điện và quy tắc kết nối; dùng kho này để tra cứu và kiểm tra kết quả AI.
- Các bước cấu hình phần cứng, kiểm tra tính hợp lệ, thiết kế thuật toán, sinh mã C và biên dịch HEX vẫn thuộc trách nhiệm của EasyMCU và các bộ phận chuyên biệt, không giao phó hoàn toàn cho AI.
- Thiết kế lớp kết nối theo hướng độc lập nhà cung cấp (provider-agnostic), để có thể thay đổi dịch vụ/model API mà không phải viết lại toàn bộ ứng dụng.
- Nếu triển khai API, khóa bí mật phải nằm ở backend/proxy; tuyệt đối không nhúng API key vào JavaScript công khai trên GitHub Pages.
- Tối ưu chi phí: chỉ gọi AI khi người dùng gửi đề bài hoặc chủ động yêu cầu phân tích lại; lưu kết quả đã phân tích; không gọi API cho các thay đổi cấu hình thông thường.
- Chưa chọn nhà cung cấp, model, gói dịch vụ hoặc ngân sách; chưa tích hợp API trả phí ở thời điểm này.

### Trạng thái và điểm dừng
- Công việc mở rộng bộ từ điển/quy tắc phân tích cục bộ tạm dừng tại đây.
- Giữ nguyên mã nguồn phân tích hiện tại làm trạng thái thử nghiệm/tham chiếu; chưa xóa hoặc thay thế.
- Chưa bắt đầu sửa kiến trúc, chưa tích hợp backend/API và chưa phát sinh chi phí.
- Khi tiếp tục, bước đầu tiên là nghiên cứu, so sánh các lựa chọn AI API, chi phí và phương án backend phù hợp với GitHub Pages; sau đó mới chốt thiết kế và xin xác nhận trước khi triển khai.
- Tạm dừng toàn bộ công việc EasyMCU tại checkpoint này theo yêu cầu người dùng.

## 2026-12-18 — Nâng cấp bộ phân tích đề bài v2 và luồng sinh mã theo nhóm

### Thay đổi
- Viết lại  (v2): nhận diện đúng 8 nhóm đề bài (LED đơn, nhiều LED, nút nhấn, LED 7 đoạn, LCD, Timer, ngắt, UART), tách rõ dữ kiện, diễn giải và thông tin còn thiếu.
- Sửa các lỗi nhận diện: LED 7 đoạn bị đếm thành 7 LED; “Xuất mức cao/thấp ra chân” bị bỏ qua; nút nhấn + LED bị nhận nhầm thành LED đơn; ngắt Timer bị nhận nhầm thành Timer; UART kết hợp LCD bị nhận nhầm thành LCD; “2 lần mỗi giây” và “sáng 500 ms rồi tắt 500 ms” tính đúng chu kỳ.
- Bước 2 dùng kết quả phân tích để tách hành động, cổng, số LED, thời gian, mức sáng thay vì dò chữ thủ công.
- Bổ sung kiểu hiệu ứng nhiều LED: chạy qua lại, chạy tuần tự, sáng xen kẽ, sáng/tắt đồng thời; cấu hình và mã C thay đổi theo kiểu hiệu ứng.
- Bổ sung cấu hình và sinh mã cho 1 nút nhấn + LED: đảo trạng thái khi nhấn và giữ nút thì sáng.
- Sơ đồ nguyên lý trực tiếp ở Bước 2 hiển thị đúng theo từng kiểu bài.
- Cập nhật data/request-vocabulary-vi.json và tests/request-analyzer-cases.json (27 ca kiểm thử).

### Giới hạn còn lại
- Nhóm LED 7 đoạn, LCD, Timer, ngắt, UART mới dừng ở nhận diện và phân tích; chưa có cấu hình phần cứng và sinh mã C. Nút nhấn chưa hỗ trợ dạng đếm số lần nhấn.
