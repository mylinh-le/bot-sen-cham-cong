# 🌸 Bot Sen – Chấm công Team Sale qua Zalo

Hệ thống chấm công, báo cáo cuối ca, phép năm, xếp loại và tính lương cho team sale, **vận hành hoàn toàn qua nhóm Zalo**. Nhân viên chỉ cần nhắn bot trong nhóm, sếp nhận báo cáo ngay trên Zalo, quản lý xem dashboard và in bảng lương trên một trang web.

**▶ Xem demo trang quản lý:** https://mylinh-le.github.io/bot-sen-cham-cong/ (dashboard, bảng công, hiệu quả, phép, bảng lương – dữ liệu giả, không cần cài gì).

> Bản demo: dữ liệu mẫu là **nhân viên giả**. Không chứa token, khoá hay ID thật – bạn tự điền khi cài.

```
Nhóm Zalo ──@Bot bắt đầu / kết ca / báo cáo──▶ n8n ──▶ Google Sheet (CSDL)
    ▲                                           │             │
    └──── bot trả lời, nhắc ca, tổng kết ◀───────┘             ▼
                                              Trang quản lý (Google Apps Script)
                                              chấm công · hiệu quả · thị trường · phép · lương
```

## Tính năng

| Ai | Làm gì |
|---|---|
| **Nhân viên** | `@Bot Lan - 14-22 - bắt đầu` · `… - kết ca` · dán báo cáo cuối ca · `… - phép năm - 20/12 - lý do` · `của tôi` |
| **Sếp** (chỉ dùng Zalo) | `hôm nay` · `tuần này` · `Lan tháng này` · `thị trường` · `đơn chờ` · `duyệt 3` · `duyệt lương` – nhận tổng kết tự động 22h30, xếp hạng thứ 2, tổng kết ngày 1 |
| **Quản lý** (trang web) | Ai đang trong ca · xử lý cờ (quên kết ca, nghi chấm hộ, OT cao) · bảng công cả tháng · xếp loại A/B/C/D · thị trường từ báo cáo · phép năm · bảng lương → gửi sếp duyệt → in |

Quy tắc mặc định (sửa trong tab `CAU_HINH`, không cần sửa code): ca đủ 8 tiếng = 1 công · muộn quá 10' ghi muộn (không trừ lương) · 4 ngày nghỉ tuần/tháng · OT từ 30' ×1,5, ngày nghỉ ×2, ngày lễ ×3 · lương tháng 13 = lương cứng ÷ 4 trả tháng 4/7/10/1. Chi tiết: [docs/phuong-an.md](docs/phuong-an.md).

Lịch tự động chạy ở các mốc cố định: giờ vào ca + 30' (6h30 · 8h30 · 14h30 theo 3 ca mẫu), 8h00 và 22h30. Khoảng 900 lần chạy/tháng, vừa gói n8n Cloud Starter. Đổi giờ ca thì sửa mốc đầu tiên ở node **Lịch mốc cố định**.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `n8n/Bot-Sen-n8n-workflow.json` | Workflow import vào n8n (webhook Zalo + lịch mốc cố định 6h30 · 8h30 · 14h30 · 8h00 · 22h30) |
| `n8n/Sen-xu-ly-code.js` | Code của node "🌸 Sen xử lý" – dán đè khi cập nhật |
| `n8n/Chay-Bot-Sen.bat` | Chạy ngrok + n8n trên Windows |
| `apps-script/Code.gs`, `Index.html` | Trang quản lý chạy bằng Google Apps Script |
| `sheet-template/…xlsx` | Mẫu Google Sheet (10 tab) kèm dữ liệu demo – upload lên Google Drive |
| `src/core.js` | Lõi nghiệp vụ dùng chung: đọc lệnh, tính công/OT/lương, xếp loại, văn bản trả lời |
| `src/build_*.js`, `src/page.tpl.html` | Script build ra workflow và trang quản lý từ `core.js` |
| `src/sim.js`, `src/test*.js` | Mô phỏng 6 tuần tin nhắn để sinh dữ liệu demo và kiểm thử |
| `docs/` | Phương án, hướng dẫn cài n8n trên Windows |

## Cài đặt nhanh

> Bản đang dùng thật cho team chạy trên **n8n Cloud** (tài khoản công ty), bot hoạt động 24/7. Hướng dẫn Windows + ngrok bên dưới dành cho chạy thử miễn phí trên máy cá nhân; workflow giống nhau, chỉ khác link webhook.

1. **Zalo:** tạo bot ở [bot.zaloplatforms.com](https://bot.zaloplatforms.com), lấy Bot Token, thêm bot vào nhóm.
2. **Google Sheet:** upload `sheet-template/Mau-Google-Sheet-du-lieu-demo.xlsx` lên Google Drive → *Mở bằng Google Trang tính*. Không đổi tên tab/cột.
3. **Google Cloud:** tạo project, bật Google Sheets API + Drive API, tạo Service Account + key JSON, **chia sẻ Sheet** cho email service account (quyền Chỉnh sửa).
4. **n8n:** cài Node.js **v22/v24** (không dùng v26) → `npm install -g n8n` → chạy `n8n/Chay-Bot-Sen.bat` (sửa tên miền ngrok trước). Chi tiết: [docs/cai-n8n-tren-windows.md](docs/cai-n8n-tren-windows.md).
5. **Workflow:** Import `n8n/Bot-Sen-n8n-workflow.json` → node **⚙️ Cài đặt**: `BOT_TOKEN`, `WEBHOOK_SECRET`, `SHEET_ID` → chọn credential *Google Service Account* cho 13 node Sheets → **Publish** → chạy nhánh **▶ Đăng ký webhook** (thấy `"ok": true`).
6. **Trong nhóm:** gõ `@<tên bot> id` → điền **Chat ID nhóm** vào `CAU_HINH › GROUP_CHAT_ID`, **tên bot** vào `TEN_BOT_ZALO`, **Zalo ID** từng người vào `NHAN_VIEN`.
7. **Trang quản lý:** Google Sheet → *Tiện ích mở rộng › Apps Script* → dán `Code.gs`, thêm HTML `Index` → *Triển khai › Ứng dụng web* (Thực thi: Tôi · Truy cập: Bất kỳ ai). Muốn khoá bằng PIN: chạy hàm `datMaPin`.

### Gỡ lỗi
- Bot im lặng → n8n tab **Executions**; trang ngrok `http://127.0.0.1:4040`; tab `LOG_ZALO` (cột `ket_qua` = "bỏ qua" nghĩa là bot không hiểu lệnh – kiểm tra `TEN_BOT_ZALO`).
- Node Sheets báo "credentials" → chưa chọn credential cho node đó.
- Sửa code node rồi nhớ **Publish** lại; trang *Executions* chỉ để xem.

## Phát triển

```bash
cd src
node sim.js          # sinh dữ liệu demo (demo.json) bằng cách cho bot xử lý tin nhắn
node test.js         # kiểm tra đọc lệnh & báo cáo
node build_n8n.js    # → Bot-Sen-n8n-workflow.json (nhúng core.js vào node Code)
node build_gas.js    # → gas/Index.html + gas/Code.gs
python3 build_xlsx.py  # → SenChamCong.xlsx (mẫu Google Sheet)
```
Sửa logic ở `core.js` rồi build lại – n8n và trang quản lý luôn dùng chung một cách tính.

## Bảo mật
- **Không commit** Bot Token, authtoken ngrok, file key JSON của service account (`.gitignore` đã chặn `bot-sen-*.json`, `*service-account*.json`).
- Trang Apps Script chạy bằng quyền chủ Sheet; Sheet không cần chia sẻ cho người xem. Trang chỉ được ghi `CHAM_CONG` và `BANG_LUONG`.
