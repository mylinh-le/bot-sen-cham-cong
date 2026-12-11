// Mô phỏng n8n + Google Sheet: tạo dữ liệu demo bằng cách cho Sen xử lý tin nhắn thật
const S = require('./core.js');
const fs = require('fs');

const HEADERS = {
  NHAN_VIEN: ['ma_nv', 'ho_ten', 'ten_goi', 'zalo_id', 'vai_tro', 'ca_mac_dinh', 'luong_cung', 'phep_nam', 'ngay_vao_lam', 'trang_thai', 'ghi_chu'],
  CA_LAM: ['ma_ca', 'ten_ca', 'gio_bat_dau', 'gio_ket_thuc', 'an_han_phut', 'nghi_giua_ca_phut', 'so_nguoi_toi_thieu', 'bi_danh'],
  NGAY_LE: ['ngay', 'ten_le', 'ghi_chu'],
  CAU_HINH: ['khoa', 'gia_tri', 'mo_ta'],
  CHAM_CONG: ['key', 'ngay', 'ma_nv', 'ho_ten', 'ma_ca', 'doi_ca', 'gio_vao', 'gio_ra', 'phut_lam', 'phut_muon', 'phut_ve_som', 'phut_ot', 'cong', 'trang_thai', 'co', 'ghi_chu', 'sua_tay'],
  BAO_CAO: ['key', 'ngay', 'ma_nv', 'ho_ten', 'ma_ca', 'thoi_gian_gui', 'ly_do_chua_chot', 'cau_hoi_khach', 'san_pham_quan_tam', 'de_xuat', 'cmt_rep', 'tin_rep', 'khach_tu_van', 'don_chot', 'doanh_so', 'task', 'muc_trong', 'noi_dung_goc'],
  DON_PHEP: ['ma_don', 'ngay_tao', 'ma_nv', 'ho_ten', 'tu_ngay', 'den_ngay', 'so_ngay', 'ly_do', 'trang_thai', 'nguoi_duyet', 'thoi_gian_duyet', 'ghi_chu_duyet', 'so_ngay_co_luong', 'gap', 'da_nhac'],
  BANG_LUONG: ['key', 'ky', 'ma_nv', 'ho_ten', 'cong_chuan', 'cong', 'phep_nam', 'ngay_le', 'ngay_nghi_tuan', 'khong_phep', 'cong_tinh_luong', 'cong_them', 'luong_cung', 'don_gia_gio', 'luong_theo_cong', 'gio_ot_thuong', 'tien_ot_thuong', 'gio_ot_ngay_nghi', 'tien_ot_ngay_nghi', 'gio_ot_le', 'tien_ot_le', 'luong_13', 'quy_13', 'thuc_linh', 'xep_loai', 'diem', 'trang_thai', 'nguoi_duyet', 'thoi_gian_duyet', 'da_gui_sep', 'ghi_chu_sep', 'thoi_gian_chot'],
  LOG_ZALO: ['thoi_gian', 'zalo_id', 'ten_zalo', 'chat_id', 'loai_chat', 'loai_lenh', 'noi_dung', 'ket_qua', 'message_id']
};
const KEYS = { CHAM_CONG: 'key', BAO_CAO: 'key', DON_PHEP: 'ma_don', BANG_LUONG: 'key' };

const GROUP = '9000000000000000001';
const T = {
  NHAN_VIEN: [
    { ma_nv: 'NV01', ho_ten: 'Nguyễn Thị Lan', ten_goi: 'Lan', zalo_id: '7100000000000000101', vai_tro: 'Sale', ca_mac_dinh: 'CA1', luong_cung: 8000000, phep_nam: 12, ngay_vao_lam: '2024-03-01', trang_thai: 'Đang làm', ghi_chu: 'DEMO' },
    { ma_nv: 'NV02', ho_ten: 'Trần Văn Minh', ten_goi: 'Minh', zalo_id: '7100000000000000102', vai_tro: 'Sale', ca_mac_dinh: 'CA1', luong_cung: 7500000, phep_nam: 12, ngay_vao_lam: '2025-01-06', trang_thai: 'Đang làm', ghi_chu: 'DEMO' },
    { ma_nv: 'NV03', ho_ten: 'Lê Thu Hoa', ten_goi: 'Hoa', zalo_id: '7100000000000000103', vai_tro: 'Sale', ca_mac_dinh: 'CA2', luong_cung: 8000000, phep_nam: 12, ngay_vao_lam: '2024-08-15', trang_thai: 'Đang làm', ghi_chu: 'DEMO' },
    { ma_nv: 'NV04', ho_ten: 'Phạm Anh Tú', ten_goi: 'Tú', zalo_id: '7100000000000000104', vai_tro: 'Sale', ca_mac_dinh: 'CA2', luong_cung: 7500000, phep_nam: 12, ngay_vao_lam: '2025-05-12', trang_thai: 'Đang làm', ghi_chu: 'DEMO' },
    { ma_nv: 'NV05', ho_ten: 'Võ Thảo Vy', ten_goi: 'Vy', zalo_id: '7100000000000000105', vai_tro: 'Sale', ca_mac_dinh: 'CA3', luong_cung: 7000000, phep_nam: 12, ngay_vao_lam: '2025-09-01', trang_thai: 'Đang làm', ghi_chu: 'DEMO' },
    { ma_nv: 'QL01', ho_ten: 'Quản Lý Demo', ten_goi: 'Quản lý', zalo_id: '7100000000000000201', vai_tro: 'Quản lý', ca_mac_dinh: '', luong_cung: '', phep_nam: '', ngay_vao_lam: '', trang_thai: 'Đang làm', ghi_chu: 'DEMO – thay bằng Zalo ID thật' },
    { ma_nv: 'SEP01', ho_ten: 'Sếp Demo', ten_goi: 'Sếp', zalo_id: '7100000000000000301', vai_tro: 'Sếp', ca_mac_dinh: '', luong_cung: '', phep_nam: '', ngay_vao_lam: '', trang_thai: 'Đang làm', ghi_chu: 'DEMO – thay bằng Zalo ID thật' }
  ],
  CA_LAM: [
    { ma_ca: 'CA1', ten_ca: '06–14', gio_bat_dau: '06:00', gio_ket_thuc: '14:00', an_han_phut: 10, nghi_giua_ca_phut: 0, so_nguoi_toi_thieu: 2, bi_danh: 'sáng,ca sáng,6-14,06-14' },
    { ma_ca: 'CA2', ten_ca: '14–22', gio_bat_dau: '14:00', gio_ket_thuc: '22:00', an_han_phut: 10, nghi_giua_ca_phut: 0, so_nguoi_toi_thieu: 2, bi_danh: 'chiều,ca chiều,tối,ca tối,14-22' },
    { ma_ca: 'CA3', ten_ca: '08–17', gio_bat_dau: '08:00', gio_ket_thuc: '17:00', an_han_phut: 10, nghi_giua_ca_phut: 60, so_nguoi_toi_thieu: 1, bi_danh: 'hành chính,ca hành chính,8-17,08-17' }
  ],
  NGAY_LE: [
    { ngay: '2026-11-24', ten_le: 'Ngày Văn hoá Việt Nam', ghi_chu: '' },
    { ngay: '2027-01-01', ten_le: 'Tết Dương lịch', ghi_chu: '' },
    { ngay: '2027-02-05', ten_le: 'Tết Âm lịch (29 Tết)', ghi_chu: 'Phương án 1 ngày cuối năm + 4 ngày đầu năm – sửa theo thông báo của công ty' },
    { ngay: '2027-02-06', ten_le: 'Tết Âm lịch (Mùng 1)', ghi_chu: '' },
    { ngay: '2027-02-07', ten_le: 'Tết Âm lịch (Mùng 2)', ghi_chu: '' },
    { ngay: '2027-02-08', ten_le: 'Tết Âm lịch (Mùng 3)', ghi_chu: '' },
    { ngay: '2027-02-09', ten_le: 'Tết Âm lịch (Mùng 4)', ghi_chu: '' },
    { ngay: '2027-04-16', ten_le: 'Giỗ Tổ Hùng Vương', ghi_chu: '' },
    { ngay: '2027-04-30', ten_le: 'Ngày Chiến thắng', ghi_chu: '' },
    { ngay: '2027-05-01', ten_le: 'Quốc tế Lao động', ghi_chu: '' },
    { ngay: '2027-09-02', ten_le: 'Quốc khánh', ghi_chu: '' },
    { ngay: '2027-09-03', ten_le: 'Quốc khánh (ngày liền kề)', ghi_chu: 'Công ty chọn 01/9 hoặc 03/9 – sửa nếu khác' },
    { ngay: '2027-11-24', ten_le: 'Ngày Văn hoá Việt Nam', ghi_chu: '' }
  ],
  CAU_HINH: [
    ['TEN_BOT', 'Sen', 'Tên bot hiển thị'], ['TEN_TEAM', 'Team Sale', 'Tên team'],
    ['GROUP_CHAT_ID', GROUP, 'Chat ID nhóm Zalo – nhắn "@Sen id" trong nhóm để lấy'],
    ['BOSS_CHAT_ID', '', 'Để trống = gửi riêng theo Zalo ID của người có vai trò Sếp'],
    ['QUAN_LY_DUOC_DUYET', '', 'Điền x nếu cho phép Quản lý duyệt đơn thay sếp'],
    ['NGAY_NGHI_TUAN', 4, 'Số ngày nghỉ tuần mỗi tháng (không cần đơn)'],
    ['GIO_CONG_CHUAN', 8, 'Số giờ của 1 ca đủ công'], ['NGUONG_NUA_CONG_GIO', 4, 'Từ mức này đến dưới 8h = 0,5 công'],
    ['CONG_QUEN_KET_CA', 0.5, 'Công tạm tính khi quên kết ca'], ['TU_DONG_DONG_SAU_GIO', 2, 'Sau giờ hết ca bao lâu thì tự đóng ca'],
    ['OT_TOI_THIEU_PHUT', 30, 'OT từ bao nhiêu phút thì được tính'], ['HE_SO_OT_THUONG', 1.5, 'OT ngày thường'],
    ['HE_SO_OT_NGAY_NGHI', 2, 'Đi làm ngày nghỉ tuần'], ['HE_SO_OT_LE', 3, 'Đi làm ngày lễ (cộng thêm ngoài lương ngày lễ)'],
    ['CANH_BAO_OT_GIO', 4, 'OT quá số giờ này/ngày thì gắn cờ'], ['LUONG13_THANG', '4,7,10,1', 'Tháng trả lương tháng 13 (mỗi lần = lương cứng ÷ 4)'],
    ['PHEP_NAM_MAC_DINH', 12, 'Quỹ phép năm mặc định'],
    ['NHAC_DAU_CA_SAU_PHUT', 15, 'Nhắc danh sách ca sau giờ bắt đầu'], ['NHAC_BAO_CAO_SAU_PHUT', 30, 'Nhắc báo cáo sau khi kết ca'],
    ['NHAC_DON_SAU_GIO', 12, 'Nhắc sếp đơn chờ quá lâu'], ['GIO_TONG_KET_NGAY', '22:30', 'Gửi sếp tổng kết ngày'],
    ['GIO_TONG_KET_TUAN', '08:00', 'Thứ 2 – gửi sếp xếp hạng tuần'], ['GIO_TONG_KET_THANG', '08:00', 'Ngày 1 – gửi sếp tổng kết tháng'],
    ['TS_NANG_SUAT', 30, 'Điểm: cmt+tin xử lý/ca so với người cao nhất'], ['TS_KET_QUA', 30, 'Điểm: đơn chốt/ca so với người cao nhất'],
    ['TS_CHUYEN_CAN', 15, 'Điểm: đủ công'], ['TS_DUNG_GIO', 10, 'Điểm: tỷ lệ ca đúng giờ'], ['TS_BAO_CAO', 15, 'Điểm: báo cáo đủ 5 mục'],
    ['TRU_DIEM_KHONG_PHEP', 5, 'Trừ điểm chuyên cần mỗi ngày nghỉ không phép'],
    ['XL_A', 85, 'Ngưỡng loại A'], ['XL_B', 70, 'Ngưỡng loại B'], ['XL_C', 50, 'Ngưỡng loại C']
  ].map(([khoa, gia_tri, mo_ta]) => ({ khoa, gia_tri, mo_ta })),
  CHAM_CONG: [], BAO_CAO: [], DON_PHEP: [], BANG_LUONG: [], LOG_ZALO: []
};

function data() { return S.prep({ nv: T.NHAN_VIEN, ca: T.CA_LAM, le: T.NGAY_LE, cauhinh: T.CAU_HINH, cc: T.CHAM_CONG, bc: T.BAO_CAO, don: T.DON_PHEP, luong: T.BANG_LUONG }); }
const sent = [];
function apply(acts) {
  acts.forEach(a => {
    if (a._op === 'send') { sent.push(a); return; }
    const sheet = a._sheet; const row = {}; HEADERS[sheet].forEach(h => { if (h in a) row[h] = a[h]; });
    const k = KEYS[sheet];
    if (!k) { T[sheet].push(row); return; }
    const i = T[sheet].findIndex(r => String(r[k]) === String(row[k]));
    if (i >= 0) T[sheet][i] = Object.assign({}, T[sheet][i], row); else T[sheet].push(row);
  });
}
function msg(nvId, text, str, chat) {
  const nv = T.NHAN_VIEN.find(n => n.ma_nv === nvId);
  const ev = { zalo_id: nv.zalo_id, ten_zalo: nv.ho_ten, chat_id: chat || GROUP, chat_type: chat ? 'PRIVATE' : 'GROUP', text, ms: S.parseDT(str), message_id: 'm' + Math.random().toString(36).slice(2, 9) };
  const acts = S.handleMessage(data(), ev); apply(acts); return acts;
}

// ---------- ngẫu nhiên có seed ----------
let seed = 20261211;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const pickN = (a, n) => { const c = a.slice(); const out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; };
const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const PRODUCTS = ['cây giống mai vàng', 'gốc hồng', 'củ ly', 'hoa cúc', 'sầu riêng Ri6', 'bưởi da xanh', 'lan hồ điệp', 'mít Thái', 'chanh dây', 'phân bón hữu cơ', 'cây kiểng lá', 'trà mãng cầu sấy', 'mứt gừng'];
const REASONS = ['chê giá cao hơn chỗ khác', 'hỏi phí ship rồi im', 'chờ hỏi ý người nhà', 'muốn xem cây thực tế', 'hết size khách cần', 'sợ cây chết khi vận chuyển', 'chưa tới mùa trồng'];
const QUESTIONS = ['cây bao lâu ra hoa', 'có bảo hành cây chết không', 'ship tỉnh mấy ngày', 'có xuất hoá đơn không', 'cách chăm sau khi nhận', 'giá sỉ từ bao nhiêu cây'];
const IDEAS = ['nên làm video chăm cây sau khi nhận hàng', 'thêm combo cây + phân bón cho khách mới', 'cần ảnh thực tế size cây rõ hơn', 'mẫu trả lời phí ship cho từng vùng', 'gom đơn tỉnh để giảm phí ship'];
const TASKS = ['rep cmt điều hướng, báo giá zalo', 'hỗ trợ xử lý các kênh, sàn', 'đối soát đơn sàn', 'chăm sóc lại khách cũ'];

function reportText(nv, ca, day, opts) {
  const fill = (p, list, n) => rnd() < p ? pickN(list, n).join('\n') : '';
  const cmt = ri(60, 320), tin = ri(380, 1300), khach = ri(40, 130);
  const don = Math.max(5, Math.round(khach * (opts.rate + (rnd() - 0.5) * 0.12)));
  const ds = rnd() < 0.6 ? (don * ri(180, 320) * 1000) : 0;
  const style = rnd();
  const nums = style < 0.3
    ? [`- Tổng cmt + tin nhắn đã rep ${cmt}+${tin}`, `- Tổng số đơn đã chốt: ${don}`]
    : [`- Cmt đã rep: ${cmt}`, `- Tin nhắn đã rep: ${tin}`, `- Khách đã tư vấn: ${khach}`, `- Đơn đã chốt: ${don}`, `- Doanh số: ${ds ? S.money(ds) : ''}`];
  return ['📊 BÁO CÁO CUỐI CA – TEAM SALE', `Nhân sự: ${nv.ho_ten}`, `Ca: ${ca}`, `Ngày: ${day.split('-').reverse().join('/')}`, '',
    '1. CÁC LÝ DO PHỔ BIẾN KHIẾN KHÁCH CHƯA CHỐT ĐƠN', fill(opts.full, REASONS, 2), '',
    '2. NHỮNG CÂU HỎI HOẶC VẤN ĐỀ KHÁCH HÀNG QUAN TÂM NHIỀU NHẤT', fill(opts.full, QUESTIONS, 2), '',
    '3. NHỮNG SẢN PHẨM ĐƯỢC KHÁCH HỎI NHIỀU HOẶC CÓ TÍN HIỆU QUAN TÂM CAO', pickN(PRODUCTS, ri(2, 4)).join('/ '), '',
    '4. ĐỀ XUẤT/GÓP Ý TỪ THỰC TẾ LÀM VIỆC:', rnd() < opts.full * 0.6 ? pick(IDEAS) : '', '',
    '5. TỶ LỆ CHỐT ĐƠN & BÁO TASK', `- ${pick(TASKS)}`, ...nums].join('\n');
}

// Hồ sơ từng người
const P = {
  NV01: { late: 0.05, ot: 0.25, rate: 0.48, full: 0.85, miss: 0.02 },
  NV02: { late: 0.10, ot: 0.10, rate: 0.40, full: 0.6, miss: 0.05 },
  NV03: { late: 0.06, ot: 0.20, rate: 0.52, full: 0.75, miss: 0.03 },
  NV04: { late: 0.35, ot: 0.05, rate: 0.34, full: 0.35, miss: 0.18 },
  NV05: { late: 0.08, ot: 0.12, rate: 0.42, full: 0.7, miss: 0.06 }
};
const FROM = '2026-11-01', TODAY = '2026-12-11', NOW_MIN = 15 * 60 + 20;
const off = { // ngày nghỉ tuần
  NV01: ['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25', '2026-12-02', '2026-12-09'],
  NV02: ['2026-11-06', '2026-11-13', '2026-11-24', '2026-11-27', '2026-12-04'],
  NV03: ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-30', '2026-12-07'],
  NV04: ['2026-11-03', '2026-11-08', '2026-11-14', '2026-11-21', '2026-11-24', '2026-11-28', '2026-12-05'],
  NV05: ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-24', '2026-12-06']
};
const leaveDay = { NV01: '2026-11-20' };
const swaps = { '2026-11-12': { NV02: '14-22', NV03: '6-14' }, '2026-12-08': { NV04: '06-14', NV01: '14h-22h' } };
const forget = { '2026-12-03': 'NV02', '2026-12-09': 'NV04' };

// Lan xin phép năm 20/11, sếp duyệt
const events = [];
events.push({ str: '2026-11-15 21:05', nv: 'NV01', text: '@Sen Lan - phép năm - 20/11 - đưa mẹ đi khám' });
events.push({ str: '2026-11-16 07:30', nv: 'SEP01', text: 'duyệt 1', chat: '7100000000000000301' });
events.push({ str: '2026-12-10 20:40', nv: 'NV05', text: '@Sen Vy - phép năm - 21/12-22/12 - về quê dự đám cưới chị' });

for (let day = FROM; day <= TODAY; day = S.addDays(day, 1)) {
  for (const nvId of Object.keys(P)) {
    if (off[nvId].includes(day) || leaveDay[nvId] === day) continue;
    const nv = T.NHAN_VIEN.find(n => n.ma_nv === nvId); const pr = P[nvId];
    if (day === '2026-11-24' && !['NV01', 'NV03'].includes(nvId)) continue; // lễ: chỉ Lan, Hoa đi làm
    const caText = (swaps[day] && swaps[day][nvId]) || { CA1: '06-14', CA2: '14-22', CA3: '08-17' }[nv.ca_mac_dinh];
    const ca = S.matchShift(caText, data());
    const st = S.parseDT(day + ' ' + ca.gio_bat_dau), en = S.parseDT(day + ' ' + ca.gio_ket_thuc);
    const stMin = S.local(st).min, enMin = S.local(en).min;
    let inMin = stMin - ri(1, 8); if (rnd() < pr.late) inMin = stMin + ri(11, 28);
    if (day === TODAY && nvId === 'NV04') inMin = stMin + 12;
    let outMin = Math.max(enMin + ri(0, 9), inMin + (enMin - stMin) + ri(0, 6));
    if (rnd() < pr.ot) outMin = enMin + ri(35, 110);
    if (rnd() < 0.03) outMin = enMin - ri(90, 200);
    const name = rnd() < 0.15 ? nv.ten_goi : nv.ho_ten;
    const lbl = caText;
    events.push({ str: `${day} ${hm(inMin)}`, nv: nvId, text: `@Sen ${name} - ${lbl} - bắt đầu` });
    if (day === TODAY && outMin > NOW_MIN) continue;
    if (forget[day] === nvId) continue;
    events.push({ str: `${day} ${hm(outMin)}`, nv: nvId, text: `@Sen ${name} - ${lbl} - kết ca` });
    if (rnd() > pr.miss) events.push({ str: `${day} ${hm(Math.min(outMin + ri(2, 20), 23 * 60 + 50))}`, nv: nvId, text: '@Sen\n' + reportText(nv, ca.ten_ca, day, pr) });
  }
}
// một vài lệnh của sếp/quản lý trong ngày hôm nay
events.push({ str: '2026-12-11 15:20', nv: 'SEP01', text: '@Sen hôm nay' });
events.sort((a, b) => a.str.localeCompare(b.str));

// chạy theo dòng thời gian, xen kẽ lịch 15 phút
let ei = 0;
for (let t = S.parseDT(FROM + ' 00:00'); t <= S.parseDT(TODAY + ' 15:20'); t += 15 * 60000) {
  while (ei < events.length && S.parseDT(events[ei].str) < t + 15 * 60000) {
    const e = events[ei++];
    if (S.parseDT(e.str) > t) apply(S.handleTick(data(), t));
    msg(e.nv, e.text, e.str, e.chat);
  }
  apply(S.handleTick(data(), t));
}
// Quản lý sửa tay ca quên kết ca của Minh 03/12
const fix = T.CHAM_CONG.find(r => r.key === '2026-12-03_NV02');
if (fix) Object.assign(fix, { gio_ra: '2026-12-03 14:06', cong: 1, phut_ot: 0, sua_tay: 'QL01 ' + '2026-12-04 09:10', ghi_chu: 'Minh báo quên kết ca, camera xác nhận 14:06', trang_thai: 'Đã sửa' });

fs.writeFileSync('demo.json', JSON.stringify({ HEADERS, T }, null, 0));
fs.writeFileSync('sent.json', JSON.stringify(sent, null, 1));
console.log('CC', T.CHAM_CONG.length, 'BC', T.BAO_CAO.length, 'DON', T.DON_PHEP.length, 'LOG', T.LOG_ZALO.length, 'SENT', sent.length);
module.exports = { HEADERS };
