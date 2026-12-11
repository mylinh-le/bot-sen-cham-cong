# Cài n8n trên máy Windows để chạy bot Sen

Hướng dẫn cho máy **Windows 64-bit**. Có 3 việc cần làm:

1. Cài n8n.
2. Mở một đường link **https công khai** để Zalo gửi tin vào n8n, dùng ngrok (miễn phí).
3. Cho n8n đọc và ghi Google Sheet, dùng Service Account (không bị hết hạn đăng nhập).

> ⚠️ **Máy phải bật 24/7.** Khi máy tắt hoặc ngủ, Sen không nhận tin chấm công và không gửi nhắc nhở. Phần cuối có hướng dẫn chỉnh máy không ngủ và tự chạy khi khởi động.

---

## Phần 1 – Cài Node.js và n8n (khoảng 10 phút)

1. Vào **nodejs.org**, tải bản **v24** hoặc **v22** (n8n chỉ hỗ trợ Node 20.19–24.x, **không dùng v26**), cài theo mặc định và bấm Next đến hết.
2. Mở **Command Prompt**: bấm phím Windows, gõ `cmd`, Enter. Gõ lệnh sau để kiểm tra:
   ```
   node -v
   ```
   Kết quả phải là `v22.x` hoặc `v24.x`.
3. Cài n8n:
   ```
   npm install -g n8n
   ```
   Lệnh chạy vài phút. Có dòng cảnh báo `WARN` cũng không sao.
4. Chạy thử:
   ```
   n8n start
   ```
   Mở trình duyệt vào **http://localhost:5678** và tạo tài khoản chủ (owner). Tài khoản này chỉ lưu trên máy bạn.
5. Muốn tắt n8n: trở lại cửa sổ cmd, bấm `Ctrl + C`.

## Phần 2 – Đường link công khai bằng ngrok (khoảng 10 phút)

Zalo chỉ gửi tin tới địa chỉ **https công khai**, không gửi được tới `localhost`.

1. Đăng ký miễn phí tại **ngrok.com** rồi tải ngrok cho Windows. Giải nén `ngrok.exe` vào thư mục `C:\ngrok`.
2. Trong trang quản trị của ngrok:
   - Vào mục **Your Authtoken** và copy lệnh dạng `ngrok config add-authtoken ...`. Dán lệnh đó vào cmd (đứng ở thư mục `C:\ngrok`) và chạy.
   - Vào mục **Domains**, nhận **1 tên miền tĩnh miễn phí**, ví dụ `sen-abc123.ngrok-free.app`. Tên miền này không đổi mỗi lần chạy, nên chỉ phải đăng ký webhook với Zalo một lần.
3. Mở file `n8n/Chay-Bot-Sen.bat` bằng Notepad, thay `TEN-MIEN-NGROK-CUA-BAN.ngrok-free.dev` (2 chỗ) bằng tên miền của bạn, rồi lưu file.
4. Tắt n8n đang chạy (nếu có) và **bấm đúp file Chay-Bot-Sen.bat**. Hai cửa sổ sẽ mở ra: một cho ngrok, một cho n8n.
5. Thử mở `https://ten-mien-cua-ban.ngrok-free.app` trên điện thoại (tắt wifi để chắc chắn đi qua mạng ngoài). Thấy trang đăng nhập n8n là thông.

## Phần 3 – Cho n8n vào Google Sheet bằng Service Account (khoảng 15 phút)

Cách này không bị hết hạn đăng nhập. Nếu dùng cách đăng nhập Google thông thường trên n8n tự cài, phải tạo ứng dụng OAuth riêng, và ở chế độ thử nghiệm thì 7 ngày lại phải đăng nhập lại một lần.

1. Đăng nhập **console.cloud.google.com** bằng tài khoản Google sẽ quản lý bot, rồi tạo project mới, đặt tên `bot-sen`.
2. Vào **APIs & Services → Library**, tìm **Google Sheets API**, bấm **Enable**. Làm tương tự với **Google Drive API**.
3. Vào **IAM & Admin → Service Accounts → Create service account**, đặt tên `sen-bot` và bấm Done.
4. Bấm vào service account vừa tạo, vào **Keys → Add key → Create new key → JSON**. Một file `.json` sẽ được tải về. **Giữ file này kín**: ai có file là ghi được vào Sheet.
5. Copy địa chỉ email của service account, có dạng `sen-bot@bot-sen-xxxx.iam.gserviceaccount.com`. Mở Google Sheet → **Chia sẻ** → thêm email này với quyền **Người chỉnh sửa**.
6. Trong n8n, vào **Credentials → Add credential**, tìm **Google Service Account API**:
   - **Service Account Email**: dán email ở bước 5.
   - **Private Key**: mở file JSON bằng Notepad, copy toàn bộ phần `"private_key": "-----BEGIN PRIVATE KEY-----...-----END PRIVATE KEY-----\n"` (chỉ lấy phần nằm trong ngoặc kép) rồi dán vào.
   - Lưu lại.
7. Workflow mới đã đặt sẵn 13 node Google Sheets (8 node Đọc, 5 node Ghi) ở chế độ **Service Account**. Bạn chỉ cần mở từng node và chọn credential vừa tạo. Thường n8n sẽ tự chọn khi chỉ có một credential.

## Phần 4 – Nạp workflow Sen

1. Trong n8n, vào **Workflows → Import from file** và chọn `Bot-Sen-n8n-workflow.json`.
2. Mở node **⚙️ Cài đặt** và dán **BOT_TOKEN**. Nếu muốn, đổi **WEBHOOK_SECRET** thành chuỗi riêng của bạn.
3. Bật workflow (**Active**). Production URL của node Zalo Webhook phải có dạng `https://ten-mien-cua-ban.ngrok-free.app/webhook/sen-zalo`.
4. Ở nhánh **▶ Đăng ký webhook**: điền token, URL ở bước 3 và secret giống bước 2, rồi bấm **Execute**. Thấy `"ok": true` là xong.
5. Vào nhóm Zalo, gõ `@<tên bot> id` để thử (ví dụ `@Bot Sen id`).

## Phần 5 – Giữ bot chạy liên tục

- **Không cho máy ngủ**: vào **Settings → System → Power**, đặt **Sleep = Never** khi cắm sạc. Màn hình tắt thì không sao.
- **Tự chạy khi bật máy**: bấm `Windows + R`, gõ `shell:startup` rồi Enter. Một thư mục sẽ mở ra; tạo trong đó một **shortcut** tới file `Chay-Bot-Sen.bat`.
- **Windows Update tự khởi động lại máy**: nhờ có shortcut ở bước trên, bot tự chạy lại sau khi đăng nhập Windows. Nên đặt Windows tự đăng nhập, hoặc nhớ đăng nhập sau mỗi lần khởi động lại.
- **Cập nhật n8n**: thỉnh thoảng chạy `npm update -g n8n`.

## Khi nào nên chuyển lên máy chủ?

Chạy trên máy cá nhân đủ để demo. Khi dùng thật cho cả team, nên chuyển n8n lên VPS (khoảng 100–200 nghìn đồng/tháng) hoặc n8n Cloud, để bot không chết khi máy tắt hay mất điện. Workflow và Google Sheet giữ nguyên, chỉ cần import lại.
