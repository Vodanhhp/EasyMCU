# EasyMCU Proteus Reader (local agent)

Bộ đọc chạy trên máy Windows của người dùng. Website GitHub Pages gửi tệp đã chọn tới dịch vụ localhost; project không được tải lên máy chủ bên ngoài.

## Yêu cầu

- Windows 10/11
- Node.js 20 trở lên
- Proteus 8 hoặc Proteus 9 đã cài trên máy (để xuất hình sơ đồ nguyên bản)
- PowerShell đi kèm Windows

## Chạy lần đầu

1. Nhấp đúp `start-proteus-agent.bat`.
2. Chờ thông báo `EasyMCU Proteus Reader đang chạy tại http://127.0.0.1:8765`.
3. Giữ cửa sổ terminal mở và mở website EasyMCU.
4. Vào **Đọc sơ đồ Proteus**, chọn tệp `.pdsprj`, bấm **Phân tích sơ đồ**.
5. Khi bấm **Phân tích sơ đồ**, EasyMCU tự động yêu cầu Proteus xuất ảnh gốc. Bộ đọc mở một bản sao tạm của project bằng Proteus, dùng chức năng Export Bitmap rồi trả ảnh về EasyMCU. Tệp gốc không bị chỉnh sửa.

Lần xuất hình, cửa sổ Proteus có thể xuất hiện trong chốc lát. Sau khi xuất xong, bộ đọc tự đóng phiên Proteus mà nó đã mở. Nếu Proteus hiện hộp thoại lạ hoặc không tìm thấy thư viện linh kiện, thao tác sẽ báo lỗi kèm tên cửa sổ và nội dung các điều khiển để xác định chính xác hộp thoại đang chặn. Không tự ý chọn câu trả lời thay người dùng.

## API

- `GET /api/health`
- `POST /api/proteus/analyze` — phân tích ROOT.DSN / ROOT.CDB và kết nối.
- `POST /api/proteus/render` — mở bản sao tạm trong Proteus và xuất ảnh PNG nguyên bản.

## Giới hạn

- Hiện tại xuất ảnh trang sơ đồ gốc (root sheet); hỗ trợ chọn nhiều sheet sẽ bổ sung sau.
- Bus wire được phân tích nhưng chưa bung thành từng tín hiệu.
- Chưa chỉnh sửa ngược project, chưa chạy mô phỏng Proteus.
- Bộ phân tích định dạng được chuyển từ dự án mã nguồn mở proteus-mcp (MIT); xem `THIRD-PARTY-NOTICES.md`.
