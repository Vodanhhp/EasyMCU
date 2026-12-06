# EasyMCU - Keil C51 Local Agent

Chu trinh nay cho phep trang EasyMCU tren GitHub Pages gui ma C den Keil C51 cai tren may Windows, bien dich va nhan tep Intel HEX.

## Yeu cau
- Windows 10/11
- Node.js
- Keil C51 da cai dat, bao gom C51.EXE, BL51.EXE, OH51.EXE va thu vien C51S.LIB
- May truy cap EasyMCU tu https://vodanhhp.github.io/EasyMCU/

## Cai dat
1. Tai thu muc `tools/keil-agent` ve may tinh.
2. Mo `start-keil-agent.bat`. Cua so lenh phai hien dia chi 127.0.0.1:17321.
3. Neu Keil khong nam o duong dan mac dinh, sua bien KEIL_C51_BIN trong file BAT den thu muc C51\\BIN.
4. De cua so lenh chay trong luc su dung EasyMCU.

## Su dung
Trong Lop 4, chon "Kiem tra Keil" de kiem tra cong cu. Sau do chon "Bien dich HEX". Neu thanh cong, EasyMCU se cho tai tep .hex.

## Bao mat
- Agent chi lang nghe tren 127.0.0.1, khong lang nghe tren dia chi LAN.
- Chi chap nhan Origin cua trang EasyMCU chinh thuc.
- Khong co endpoint chay lenh tuy y; agent chi goi C51, BL51 va OH51 voi tham so duoc tao boi agent.
- Tep nguon va tep trung gian nam trong thu muc tam cua Windows.

## Gioi han
- Phien ban dau ho tro AT89S52, AT89S51 va AT89C51.
- Tan so thach anh duoc ghi trong ma nguon; viec chon tan so trong Keil khong tu dong cau hinh timer. Ma delay vong lap hien tai chi la gan dung.
- HEX chi la ket qua bien dich, khong thay the viec mo phong Proteus hoac nap thu tren phan cung.
