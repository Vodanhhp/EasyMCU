# EasyMCU Proteus Reader (local agent)

Bộ đọc sơ đồ chạy trên máy Windows của người dùng; website GitHub Pages gửi tệp đã chọn tới dịch vụ localhost này. Tệp không được tải lên máy chủ bên ngoài.

## Chạy lần đầu

1. Cài Node.js 20 trở lên.
2. Nhấp đúp `start-proteus-agent.bat`.
3. Chờ thông báo `EasyMCU Proteus Reader đang chạy tại http://127.0.0.1:8765`.
4. Giữ cửa sổ terminal mở và mở website EasyMCU.
5. Vào **Đọc sơ đồ Proteus**, chọn tệp `.pdsprj`, bấm **Phân tích sơ đồ**.

## API

- `GET /api/health`
- `POST /api/proteus/analyze` JSON: `{ "fileName": "...", "data": "<base64>" }`

## Giới hạn bản thử nghiệm

- Đọc project Proteus 8 có `ROOT.DSN` và tùy chọn `ROOT.CDB`.
- Dựng component, pin, wire, terminal, junction và netlist.
- Bus wire mới được thống kê, chưa tách thành từng tín hiệu.
- Chưa chỉnh sửa ngược project, chưa chạy mô phỏng Proteus.
- Bộ phân tích định dạng được chuyển từ dự án mã nguồn mở proteus-mcp (MIT); xem `THIRD-PARTY-NOTICES.md`.
