# Phương án: Hệ thống chấm công Team Sale qua Zalo – Bot "Sen"

> Bản demo trung tính – không chứa tên công ty, kênh hay nhân sự thật. Dữ liệu mẫu là giả.

## 1. Kiến trúc
- Nhóm Zalo ↔ Zalo Bot (chỉ nhận tin khi được @nhắc tên) → n8n (Webhook, HTTP Request, Google Sheets, Code – chạy được cả self-host lẫn Cloud) → Google Sheet (CSDL).
- Trang quản lý: quản lý (leader) dùng để xử lý cờ, xem hiệu quả, làm lương. Sếp chủ yếu dùng Zalo – mọi tin gửi sếp đọc trọn trong Zalo. Tin > 2000 ký tự tự tách (1/2), (2/2).
- Nguyên tắc theo chuẩn ERP (ERPNext/Odoo): tách log gốc (Employee Checkin) và bảng công tính ra (Attendance); khai báo ca + ân hạn; cờ muộn/sớm không đổi trạng thái công; 1 ca mở/người; tự đóng ca khi quên; chốt kỳ lương.
- Số liệu luôn tính bằng code (`src/core.js`), dùng chung cho n8n và trang quản lý. Không dùng AI để tính số.

## 2. Bảng dữ liệu (Google Sheet)
NHAN_VIEN (mã, họ tên, Zalo ID, vai trò Sếp/Quản lý/Sale, ca mặc định, lương cứng, quỹ phép năm) · CA_LAM (06–14, 14–22, 08–17; ân hạn 10') · NGAY_LE · LOG_ZALO (chỉ ghi thêm) · CHAM_CONG (1 dòng/người/ngày) · BAO_CAO · DON_PHEP · CAU_HINH · BANG_LUONG (snapshot đã chốt).

## 3. Lệnh Zalo (thay `@Bot` bằng tên bot của bạn)
- Nhân viên: `@Bot Tên - ca - bắt đầu` · `@Bot Tên - ca - kết ca` · `@Bot` + "📊 BÁO CÁO CUỐI CA…" · `@Bot Tên - phép năm - 20/12-21/12 - lý do` · `@Bot huỷ đơn [số]` · `@Bot của tôi`.
- Sếp/quản lý: `hôm nay` · `hôm qua` / `ngày dd/mm` · `tuần này` · `tháng này` · `[tên] tháng này` · `thị trường` · `đơn chờ` · `duyệt [số]` / `từ chối [số] lý do` / `duyệt hết` · `duyệt lương` / `sửa lương: ghi chú` · `giúp` · `id`.
- Người gửi xác định theo Zalo ID; tên gõ khác tên đăng ký → cờ "nghi chấm hộ". Người lạ → bot báo Zalo ID để quản lý thêm.
- Lương, xếp loại chi tiết chỉ gửi chat riêng.

## 4. Chấm công
- Ca thực tế lấy theo tin "bắt đầu"; nhân viên tự đổi ca với nhau, bot ghi nhận "đổi ca".
- ≥ 8 tiếng = 1 công; 4–<8 tiếng = 0,5 công + cờ thiếu giờ; < 4 tiếng = 0 công; quên kết ca → tự đóng sau 2h, tạm 0,5 công, không tính OT.
- Muộn quá 10' → ghi muộn (trừ điểm xếp loại, **không trừ lương** – Điều 127 BLLĐ 2019 cấm phạt tiền/cắt lương thay kỷ luật).
- Báo cáo gửi trước/sau "kết ca" đều được; 30' sau kết ca chưa có báo cáo → nhắc; bot báo mục còn trống.
- Mục 5 của báo cáo: Cmt đã rep / Tin nhắn đã rep / Khách đã tư vấn / Đơn đã chốt / Doanh số (tuỳ chọn) / Task. Vẫn đọc được kiểu "231+1144".

## 5. Nghỉ
- 4 ngày nghỉ tuần/tháng: không cần đơn; vượt 4 mà không có phép năm duyệt → nghỉ không phép 🚩.
- Phép năm: nộp đơn qua bot → kiểm tra quỹ (mặc định 12 ngày/năm) và người trực ca → nhắn riêng sếp duyệt → báo kết quả vào nhóm. Chờ > 12h → nhắc sếp. Phép duyệt = vẫn tính công; hết quỹ → phần vượt không lương.

## 6. Lương (lương cứng + OT)
- Công chuẩn = số ngày trong tháng − 4. Lương theo công = lương cứng ÷ công chuẩn × công thực tế.
- Đơn giá giờ = lương cứng ÷ công chuẩn ÷ 8.
- OT ngày thường: phần quá 8 tiếng, từ 30 phút (tính đủ phút) × 1,5 – tự động; OT > 4h/ngày gắn cờ.
- Đi làm ngày nghỉ tuần (nghỉ < 4 ngày/tháng): × 2. Ngày lễ: giờ làm × 3 (cộng ngoài lương ngày lễ).
- Lương tháng 13: lương cứng ÷ 4 mỗi quý, trả tháng 4, 7, 10 và tháng 1 năm sau.
- Quy trình: quản lý chốt công & xử lý cờ → "Gửi sếp duyệt" → bot nhắn riêng sếp → sếp trả lời "duyệt lương" → khoá tháng → in bảng lương.

## 7. Xếp loại (100 điểm, trọng số trong CAU_HINH)
Năng suất 30 (cmt+tin/ca) · Kết quả 30 (đơn/ca) · Chuyên cần 15 · Đúng giờ 10 · Báo cáo đủ 15. A ≥ 85 · B 70–84 · C 50–69 · D < 50.

## 8. Tự động (lịch mốc cố định: 6h30, 8h30, 14h30 nhắc đầu ca · 8h00 · 22h30)
Nhắc đầu từng ca · tự đóng ca quên kết ca · nhắc thiếu báo cáo · nhắc đơn chờ · gửi bảng lương chờ duyệt · tổng kết ngày 22h30 · xếp hạng tuần 8h thứ 2 · tổng kết tháng ngày 1.

## Rủi ro
- Zalo Bot chính thức chỉ nhận tin trong nhóm khi được @nhắc tên. Không dùng node đăng nhập Zalo cá nhân (rủi ro khoá tài khoản).
- n8n chạy trên máy cá nhân thì máy phải bật 24/7; dùng thật nên chuyển lên VPS hoặc n8n Cloud.
