const S=require('./core.js');
const rep=`📊 BÁO CÁO CUỐI CA – TEAM SALE
Nhân sự: Thuỳ Trang
Ca: 14-22h
Ngày: 10/12/2026


1. CÁC LÝ DO PHỔ BIẾN KHIẾN KHÁCH CHƯA CHỐT ĐƠN


2. NHỮNG CÂU HỎI HOẶC VẤN ĐỀ KHÁCH HÀNG QUAN TÂM NHIỀU NHẤT


3. NHỮNG SẢN PHẨM ĐƯỢC KHÁCH HỎI NHIỀU HOẶC CÓ TÍN HIỆU QUAN TÂM CAO
cúc/ gốc hồng/  củ ly


4. ĐỀ XUẤT/GÓP Ý TỪ THỰC TẾ LÀM VIỆC:


5. TỶ LỆ CHỐT ĐƠN  & BÁO TASK
- Bên IVKC  rep cmt điều hướng, báo giá zalo
- Hỗ trợ xử lý các kênh, sàn
- Tổng cmt + tin nhắn đã rep 231+1144
- Tổng số đơn đã chốt: 62`;
console.log(S.parseCommand('@Sen\n'+rep,'2026-12-11').type, S.parseReport(rep));
const t='2026-12-11';
['@Sen Thuỳ Trang - ca 14-22h - bắt đầu','@Sen Trang - 14h-22h - kết ca','Sen Lan - ca sáng - bắt đầu','@Sen Lan - 6-14 - ket ca','@Sen Lan - phép năm - 24/12 - việc riêng','@Sen Lan - phép năm - 30/12-2/1 - về quê','@Sen duyệt 3','@Sen từ chối 3 cuối năm đông đơn','duyệt hết','@Sen duyệt lương','sửa lương: OT của Tú sai','@Sen hôm nay','@Sen ngày 9/12','@Sen Hoa tháng này','@Sen thị trường tháng','@Sen của tôi','@Sen đơn chờ','@Sen huỷ đơn 2','@Sen giúp','hello mọi người'].forEach(x=>console.log(x,'=>',JSON.stringify(S.parseCommand(x,t))));
console.log(['6,5tr','4.500.000','231','1.144','2tr5','300k'].map(S.num));
