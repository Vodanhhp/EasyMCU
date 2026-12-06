# Kiến trúc dữ liệu linh kiện và hiểu sơ đồ

## Mục tiêu

EasyMCU phải phân biệt ba việc:

1. **Đọc sơ đồ Proteus:** trích xuất linh kiện, mã/giá trị hiển thị, package/model nếu có, chân, dây, net, bus và vị trí.
2. **Hiểu linh kiện:** nhận dạng đúng linh kiện và tra cứu dữ liệu kỹ thuật có nguồn.
3. **Đánh giá mạch:** đối chiếu kết nối thực tế với chức năng chân, yêu cầu nguồn, mức logic và điều kiện trong datasheet.

Hồ sơ linh kiện mô tả bản thân linh kiện; dữ liệu một lần phân tích Proteus mô tả linh kiện đó đang được mắc như thế nào. Không trộn hai loại dữ liệu này.

## Nguyên tắc bắt buộc

- Không tự ý thay đổi sơ đồ Proteus hoặc tự nối lại chân.
- Không kết luận linh kiện sai chỉ vì một chân không có dây trong ROOT.DSN: cần kiểm tra chân nguồn ẩn, bus, pin reference, global net và đặc điểm symbol/model.
- Không suy đoán mã linh kiện chính xác chỉ từ tên hiển thị có thể mơ hồ. Phải lưu trạng thái nhận dạng: exact / probable / ambiguous / unconfirmed.
- Không đánh đồng thông tin từ symbol library với thông số điện của datasheet.
- Mỗi kết luận kỹ thuật phải chỉ ra dữ liệu nguồn và điều kiện áp dụng.
- Dữ liệu chưa biết để trống; không tự điền giá trị mặc định.
- Giữ nguyên bản gốc Proteus. Kết quả phân tích chỉ là lớp thông tin bổ sung.

## Mô hình dữ liệu

### A. Hồ sơ linh kiện chuẩn

Schema: `data/component-record.schema.json`.

Một hồ sơ đại diện cho một mã linh kiện/biến thể cụ thể và chứa:

- Nhận dạng: hãng, mã đặt hàng đầy đủ, họ/series, bí danh và mức chắc chắn nhận dạng.
- Package: mã package, kiểu lắp, số chân.
- Pinout theo từng package: số chân, tên chân, tên thay thế, chức năng, loại điện (input/output/tri-state/power/ground...), mức active và miền điện áp.
- Thông số điện: nguồn khuyến nghị, giới hạn hoạt động, absolute maximum ratings.
- Truth table khi có: ví dụ DIR và /G của bus transceiver.
- Tài liệu: datasheet, errata, application note, phiên bản/revision, ngày và nguồn.
- Chất lượng dữ liệu: verified / partially_verified / unverified / draft; giới hạn và nguồn theo từng trường.

Không dùng một pinout chung cho mọi package. Cùng một họ IC có thể có biến thể số chân, package hoặc suffix khác nhau.

### B. Dữ liệu instance trong sơ đồ

Mỗi lần phân tích lưu riêng:

- Instance reference trong Proteus (U1, U2...).
- Part/value/model mà Proteus khai báo.
- Package và symbol/model identifier nếu trích xuất được.
- Danh sách pin thực tế từ ROOT.CDB/ROOT.DSN.
- Net mà mỗi chân thuộc về; trạng thái chưa xác định phải giữ là chưa xác định.
- Nguồn dữ liệu và cảnh báo parser.

Liên kết hồ sơ linh kiện với instance chỉ được xác nhận khi mã part và package đủ chắc chắn. Nếu chưa chắc, giao diện yêu cầu người dùng xác nhận hoặc hiển thị các ứng viên.

### C. Kết quả đánh giá

Mỗi phát hiện cần có:

- Mức: confirmed_error / suspected_issue / information / optional_suggestion.
- Đối tượng: instance, pin hoặc net.
- Quan sát: kết nối đọc được từ Proteus.
- Quy tắc và điều kiện được áp dụng.
- Bằng chứng: datasheet/source + revision + trang/bảng/đoạn nếu có.
- Mức tin cậy và lý do.
- Cách người dùng tự kiểm tra.

Không có bằng chứng đủ mạnh thì không đưa ra kết luận confirmed_error.

## Chiến lược nguồn dữ liệu

Ưu tiên theo thứ tự:

1. **Datasheet/tài liệu chính hãng:** nguồn chuẩn cho pinout, electrical characteristics, operating conditions, truth table và absolute maximum ratings.
2. **Dữ liệu EDA có cấu trúc:** Proteus library/model, KiCad symbol libraries, các kho symbol/footprint công khai. Dùng để bổ trợ tên chân, số chân, package và hình học symbol; không dùng thay thông số điện chính hãng.
3. **Nhà cung cấp dữ liệu linh kiện:** chỉ tích hợp khi xác minh được API/định dạng truy cập, phạm vi dữ liệu, điều khoản sử dụng và quyền lưu cache.
4. **Tài liệu do người dùng cung cấp:** cho phép đính kèm datasheet hoặc xác nhận đúng biến thể khi nguồn trực tuyến không đủ.

Không mặc định một website trung gian cho phép tải tự động, trích xuất hàng loạt hoặc lưu bản sao. Mỗi adapter nguồn cần ghi URL, thời điểm truy xuất, điều khoản/giấy phép và loại dữ liệu được phép lưu.

## Luồng tra cứu đề xuất

1. Parser Proteus đọc instance và netlist; giữ dữ liệu gốc.
2. Bộ nhận dạng chuẩn hóa mã linh kiện, hãng, suffix, package và số chân.
3. Nếu nhận dạng không duy nhất, dừng ở trạng thái ambiguous và hỏi xác nhận; không tự chọn ứng viên đầu tiên.
4. Tra cứu tài liệu chính hãng; lấy pinout và thông số cần thiết.
5. Bộ trích xuất chuyển thông tin sang hồ sơ có cấu trúc. Mọi trường trích xuất phải gắn nguồn và trạng thái kiểm chứng.
6. Đối chiếu số chân/package giữa Proteus và hồ sơ. Nếu không khớp, không chạy rule check điện.
7. Chạy các quy tắc có phạm vi rõ ràng trên netlist đã phân tích.
8. Hiển thị cùng lúc: hình sơ đồ gốc, chi tiết instance/chân/net, dữ liệu datasheet và phát hiện có bằng chứng.

## Hiển thị trong EasyMCU

Khi chọn một IC, màn hình nên có:

- **Thông tin nhận dạng:** mã, hãng, package, mức chắc chắn.
- **Sơ đồ chân:** pinout đúng package; chọn chân trên hình thì tô sáng chân tương ứng trong bảng.
- **Kết nối Proteus:** mỗi chân đang nối net nào; nhấn vào net để xem các đầu chân cùng net.
- **Datasheet:** tên tài liệu, hãng phát hành, revision, liên kết mở tài liệu; nếu có số trang/bảng thì dẫn tới đúng vị trí.
- **Đối chiếu:** chức năng chân theo datasheet so với kết nối hiện tại.
- **Cảnh báo:** tách lỗi đã xác nhận, điểm nghi vấn và gợi ý tùy chọn.

Không trình bày một kết quả AI chung chung kiểu “mạch đúng/sai” mà không cho xem dữ liệu làm căn cứ.

## Cache và cập nhật

- Chỉ cache linh kiện đã được người dùng tra cứu hoặc xuất hiện trong sơ đồ; không tải trước toàn bộ danh mục IC.
- Khóa hồ sơ bằng manufacturer + exact part number + package/revision phù hợp, không chỉ bằng tên hiển thị.
- Cache metadata, pinout đã chuẩn hóa, trích đoạn cần thiết và URL tài liệu; chỉ lưu PDF đầy đủ khi điều khoản nguồn cho phép.
- Lưu hash, ngày truy xuất, revision và trạng thái kiểm chứng để phát hiện dữ liệu cũ.
- Không ghi đè hồ sơ đã xác minh bằng kết quả trích xuất mới chưa kiểm duyệt.
- Cho phép người dùng báo sai và yêu cầu xác nhận lại.

## Phạm vi triển khai theo giai đoạn

### Giai đoạn 1 — Nền dữ liệu
- Tạo schema chung cho linh kiện.
- Tạo bộ nhận dạng và chuẩn hóa part number.
- Tạo cấu trúc nguồn tài liệu và cache metadata.
- Thử nghiệm với AT89C52 và 74HC245 trong bài 8LED_ChopTat.

### Giai đoạn 2 — Hiển thị dữ liệu
- Hiển thị hồ sơ, pinout, nguồn datasheet và các net thực tế.
- So khớp số chân/package trước khi đánh giá.
- Không tự động sửa sơ đồ.

### Giai đoạn 3 — Bộ quy tắc
- Bắt đầu từ các quy tắc chắc chắn: nguồn/GND, chân enable, reset, clock, mức logic và điều kiện điện áp.
- Mỗi rule có tài liệu nguồn, điều kiện áp dụng, ca kiểm thử đúng/sai và mức độ kết luận.
- Mở rộng dần theo họ linh kiện; không dùng một rule chung cho mọi IC.

### Giai đoạn 4 — Mở rộng nguồn
- Đánh giá API/dataset và điều khoản của từng nguồn trước khi tích hợp.
- Chỉ thêm adapter có thể kiểm chứng và duy trì được.

## Ca kiểm thử khởi đầu: 74HC245

Dùng U2 và U3 trong mạch 8LED_ChopTat để kiểm thử luồng dữ liệu:

- Nhận dạng chính xác biến thể 74HC245 và package trước.
- Hiển thị pin 1 DIR, pin 10 GND, pin 19 /G, pin 20 VCC và các chân A/B theo datasheet của đúng hãng/biến thể.
- Đối chiếu các net thực tế từ Proteus; không suy ra chân nối chỉ từ thứ tự hoặc vị trí hình học.
- Đọc truth table để giải thích hướng truyền và trạng thái enable.
- Chỉ cảnh báo nếu có bằng chứng; chân không nối chỉ là một quan sát cho tới khi xác minh được chức năng và ý đồ mạch.

AT89C52 là ca thử thứ hai để kiểm tra package, pin nguồn, XTAL, reset và chân I/O theo đúng biến thể datasheet.

## Điều kiện hoàn thành giai đoạn 1

- Schema có kiểm tra tự động.
- Một hồ sơ mẫu có nguồn chính hãng và pinout theo package.
- Parser instance/netlist giữ độc lập với hồ sơ linh kiện.
- Có test cho nhận dạng chính xác, nhận dạng mơ hồ, package không khớp và dữ liệu thiếu.
- Không có cảnh báo confirmed_error nào được phát ra nếu thiếu bằng chứng nguồn.
