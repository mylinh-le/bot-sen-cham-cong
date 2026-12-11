// ===== BOT SEN – xử lý tin nhắn & lịch tự động =====
// Logic nằm trong SEN (bên dưới). Quy tắc sửa trong tab CAU_HINH, không cần sửa code.
// ===== SEN CORE – lõi nghiệp vụ dùng chung cho n8n và trang quản lý =====
// Không gọi mạng, không phụ thuộc thư viện. Giờ Việt Nam = UTC+7 (không có giờ mùa hè).
const SEN = (() => {
  const TZ_MS = 7 * 3600 * 1000;
  const pad = n => String(n).padStart(2, '0');

  // ---------- Chuỗi ----------
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  }
  function num(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return v;
    let s = norm(v).replace(/\s/g, '');
    let mult = 1;
    const tr = s.match(/^(\d+)(?:tr|trieu)(\d*)$/);
    if (tr) return Number(tr[1]) * 1e6 + (tr[2] ? Number(tr[2].padEnd(3, '0').slice(0, 3)) * 1e3 : 0);
    if (/(tr|trieu)$/.test(s)) { mult = 1e6; s = s.replace(/(tr|trieu)$/, ''); }
    else if (/k$/.test(s)) { mult = 1e3; s = s.replace(/k$/, ''); }
    if (mult > 1) s = s.replace(',', '.');
    else if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n * mult;
  }
  const money = n => Math.round(n || 0).toLocaleString('vi-VN').replace(/,/g, '.');

  // ---------- Thời gian ----------
  function local(ms) {
    const d = new Date(ms + TZ_MS);
    const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    const hm = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
    return { date, hm, str: `${date} ${hm}`, dow: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  // "2026-12-11 14:03" | "11/12/2026 14:03:00" | "2026-12-11" | số serial của Sheets -> ms (giờ VN)
  function parseDT(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return Math.round((v - 25569) * 86400000) - TZ_MS;
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - TZ_MS;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - TZ_MS;
    return null;
  }
  const dateOf = v => { const t = parseDT(v); return t == null ? '' : local(t).date; };
  const hmOf = v => { const t = parseDT(v); return t == null ? '' : local(t).hm; };
  const addDays = (date, n) => local(parseDT(date) + n * 86400000).date;
  const daysInMonth = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  const hmToMin = hm => { const m = String(hm || '').match(/(\d{1,2})[:h](\d{2})?/); return m ? +m[1] * 60 + +(m[2] || 0) : null; };
  const vnDate = d => { const [y, m, dd] = d.split('-'); return `${dd}/${m}`; };
  const fmtH = mins => { mins = Math.round(mins); const h = Math.floor(mins / 60), m = mins % 60; return m ? `${h}h${pad(m)}` : `${h}h`; };
  function monthStart(date) { return date.slice(0, 7) + '-01'; }
  function weekStart(date) { const dow = local(parseDT(date)).dow; return addDays(date, -((dow + 6) % 7)); }
  function eachDay(from, to) { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; }

  // ---------- Cấu hình ----------
  const DEFAULT_CFG = {
    NGAY_NGHI_TUAN: 4, GIO_CONG_CHUAN: 8, NGUONG_NUA_CONG_GIO: 4, CONG_QUEN_KET_CA: 0.5,
    OT_TOI_THIEU_PHUT: 30, HE_SO_OT_THUONG: 1.5, HE_SO_OT_NGAY_NGHI: 2, HE_SO_OT_LE: 3,
    CANH_BAO_OT_GIO: 4, TU_DONG_DONG_SAU_GIO: 2, NHAC_BAO_CAO_SAU_PHUT: 30, NHAC_DON_SAU_GIO: 12,
    NHAC_DAU_CA_SAU_PHUT: 30, GIO_TONG_KET_NGAY: '22:30', GIO_TONG_KET_TUAN: '08:00', GIO_TONG_KET_THANG: '08:00',
    LUONG13_THANG: '4,7,10,1', PHEP_NAM_MAC_DINH: 12,
    TS_NANG_SUAT: 30, TS_KET_QUA: 30, TS_CHUYEN_CAN: 15, TS_DUNG_GIO: 10, TS_BAO_CAO: 15,
    XL_A: 85, XL_B: 70, XL_C: 50, TRU_DIEM_KHONG_PHEP: 5,
    GROUP_CHAT_ID: '', BOSS_CHAT_ID: '', TEN_BOT: 'Sen', TEN_BOT_ZALO: 'Sen', TEN_TEAM: 'Team Sale'
  };
  function cfgFrom(rows) {
    const c = Object.assign({}, DEFAULT_CFG);
    (rows || []).forEach(r => {
      const k = String(r.khoa || '').trim(); if (!k) return;
      const v = r.gia_tri;
      c[k] = (typeof DEFAULT_CFG[k] === 'number') ? num(v) : String(v == null ? '' : v).trim();
    });
    return c;
  }

  // ---------- Dữ liệu ----------
  // data = {nv, ca, le, cc, bc, don, luong, cfg}
  function prep(raw) {
    const clean = a => (a || []).filter(r => r && Object.values(r).some(v => v !== '' && v != null));
    const d = {
      nv: clean(raw.nv).filter(r => r.ma_nv), ca: clean(raw.ca).filter(r => r.ma_ca),
      le: clean(raw.le), cc: clean(raw.cc).filter(r => r.ma_nv), bc: clean(raw.bc).filter(r => r.ma_nv),
      don: clean(raw.don).filter(r => r.ma_don), luong: clean(raw.luong),
      cfg: raw.cfg && raw.cfg.NGAY_NGHI_TUAN != null ? raw.cfg : cfgFrom(raw.cauhinh)
    };
    d.holidays = new Set(d.le.map(r => dateOf(r.ngay)).filter(Boolean));
    d.ccByKey = {}; d.cc.forEach(r => { d.ccByKey[r.key || (dateOf(r.ngay) + '_' + r.ma_nv)] = r; });
    d.bcByKey = {}; d.bc.forEach(r => { d.bcByKey[r.key || (dateOf(r.ngay) + '_' + r.ma_nv)] = r; });
    return d;
  }
  const activeStaff = d => d.nv.filter(n => norm(n.trang_thai || 'dang lam') !== 'nghi viec');
  const sales = d => activeStaff(d).filter(n => norm(n.vai_tro) === 'sale');
  const isBoss = n => n && norm(n.vai_tro) === 'sep';
  const isManager = n => n && ['sep', 'quan ly'].includes(norm(n.vai_tro));
  const bossList = d => activeStaff(d).filter(isBoss);
  const shortName = n => n ? (n.ten_goi || String(n.ho_ten).split(' ').pop()) : '?';

  // ---------- Ca ----------
  function shiftInfo(ca) {
    return { ma: ca.ma_ca, start: hmToMin(ca.gio_bat_dau), end: hmToMin(ca.gio_ket_thuc), grace: num(ca.an_han_phut || 0), ca };
  }
  function matchShift(text, d) {
    const t = norm(text);
    for (const ca of d.ca) {
      const aliases = [ca.ma_ca, ca.ten_ca].concat(String(ca.bi_danh || '').split(',')).map(norm).filter(Boolean);
      if (aliases.some(a => t === a || t === 'ca ' + a)) return ca;
    }
    const m = t.match(/(\d{1,2})(?:[h:](\d{2})?)?\s*(?:-|den|toi|–)\s*(\d{1,2})/);
    if (m) {
      const s = +m[1] * 60 + +(m[2] || 0), e = +m[3] * 60;
      const hit = d.ca.find(ca => hmToMin(ca.gio_bat_dau) === s && Math.floor(hmToMin(ca.gio_ket_thuc) / 60) * 60 === e)
        || d.ca.find(ca => hmToMin(ca.gio_bat_dau) === s);
      if (hit) return hit;
    }
    return null;
  }
  const shiftLabel = ca => ca ? (ca.ten_ca || ca.ma_ca) : '?';

  // ---------- Tính công 1 dòng ----------
  function calcRow(row, d) {
    const cfg = d.cfg;
    const ca = d.ca.find(c => c.ma_ca === row.ma_ca);
    const si = ca ? shiftInfo(ca) : null;
    const tin = parseDT(row.gio_vao), tout = parseDT(row.gio_ra);
    const r = { phut_lam: 0, phut_muon: 0, phut_ve_som: 0, phut_ot: 0, cong: 0, trang_thai: '', flags: [] };
    const manual = String(row.sua_tay || '').trim() !== '';
    if (tin != null && si) {
      const late = local(tin).min - si.start;
      if (late > si.grace) r.phut_muon = late;
    }
    if (tin != null && tout != null && tout > tin) {
      const span = Math.round((tout - tin) / 60000);
      const brk = si ? num(si.ca.nghi_giua_ca_phut || 0) : 0;
      r.phut_lam = span > 300 ? span - brk : span;
      if (si && local(tout).min < si.end) r.phut_ve_som = si.end - local(tout).min;
      const std = cfg.GIO_CONG_CHUAN * 60;
      if (r.phut_lam >= std) r.cong = 1;
      else if (r.phut_lam >= cfg.NGUONG_NUA_CONG_GIO * 60) { r.cong = 0.5; r.flags.push('thiếu giờ'); }
      else { r.cong = 0; r.flags.push('dưới 4h'); }
      const ot = r.phut_lam - std;
      if (ot >= cfg.OT_TOI_THIEU_PHUT) r.phut_ot = ot;
      if (ot > cfg.CANH_BAO_OT_GIO * 60) r.flags.push('OT cao');
      r.trang_thai = r.cong === 1 ? 'Có mặt' : (r.cong === 0.5 ? 'Nửa công' : 'Thiếu giờ');
    } else if (tin != null) {
      if (norm(row.trang_thai) === 'quen ket ca') { r.cong = cfg.CONG_QUEN_KET_CA; r.trang_thai = 'Quên kết ca'; r.flags.push('quên kết ca'); }
      else r.trang_thai = 'Đang làm';
    } else if (tout != null) { r.trang_thai = 'Thiếu check-in'; r.flags.push('thiếu check-in'); }
    if (r.phut_muon) r.flags.push('muộn ' + r.phut_muon + "'");
    if (String(row.doi_ca || '').trim()) r.flags.push('đổi ca');
    String(row.co || '').split(',').map(s => s.trim()).filter(s => s && !s.startsWith('da_')).forEach(f => { if (!r.flags.includes(f)) r.flags.push(f); });
    if (manual) { // quản lý sửa tay: ưu tiên số công/OT đã nhập
      if (row.cong !== '' && row.cong != null) r.cong = num(row.cong);
      if (row.phut_ot !== '' && row.phut_ot != null) r.phut_ot = num(row.phut_ot);
      r.flags = r.flags.filter(f => !['quên kết ca', 'thiếu giờ', 'dưới 4h', 'OT cao', 'thiếu check-in', 'nghi chấm hộ'].includes(f));
      if (r.trang_thai === 'Quên kết ca' || r.trang_thai === 'Thiếu check-in') r.trang_thai = 'Đã sửa';
    }
    return r;
  }

  // ---------- Báo cáo cuối ca ----------
  const SECTION_KEYS = ['ly_do_chua_chot', 'cau_hoi_khach', 'san_pham_quan_tam', 'de_xuat', 'so_lieu'];
  function parseReport(text) {
    const lines = String(text || '').split(/\r?\n/);
    const sec = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    let cur = 0;
    for (const raw of lines) {
      const line = raw.trim();
      const m = line.match(/^([1-5])\s*[.)/:-]\s*(.*)$/);
      if (m) {
        cur = +m[1];
        const rest = m[2]; const idx = rest.indexOf(':');
        if (idx >= 0 && rest.slice(idx + 1).trim()) sec[cur].push(rest.slice(idx + 1).trim());
        continue;
      }
      if (cur && line) sec[cur].push(line);
    }
    const out = { ly_do_chua_chot: sec[1].join('\n'), cau_hoi_khach: sec[2].join('\n'), san_pham_quan_tam: sec[3].join('\n'), de_xuat: sec[4].join('\n'),
      cmt_rep: 0, tin_rep: 0, khach_tu_van: 0, don_chot: 0, doanh_so: 0, task: '' };
    const tasks = [];
    for (const raw of sec[5]) {
      const line = raw.replace(/^[-•*+]\s*/, '');
      const n = norm(line);
      const val = (line.split(':').slice(1).join(':') || '').trim();
      const nums = (val || line).match(/\d[\d.,]*(?:\s*(?:tr|trieu|k))?/gi) || [];
      if (/cmt|comment|binh luan/.test(n) && /tin|inbox/.test(n) && /\+/.test(line)) {
        const m = line.match(/(\d[\d.,]*)\s*\+\s*(\d[\d.,]*)/);
        if (m) { out.cmt_rep = num(m[1]); out.tin_rep = num(m[2]); continue; }
      }
      if (/doanh so|doanh thu/.test(n) && nums.length) { out.doanh_so = num(nums[0]); continue; }
      if (/(cmt|comment|binh luan)/.test(n) && nums.length) { out.cmt_rep = num(nums[0]); continue; }
      if (/(tin nhan|inbox|tin)/.test(n) && /rep|tra loi|xu ly/.test(n) && nums.length) { out.tin_rep = num(nums[0]); continue; }
      if (/khach/.test(n) && /tu van|tiep|inbox|hoi/.test(n) && nums.length) { out.khach_tu_van = num(nums[0]); continue; }
      if (/don/.test(n) && /chot|ban|len/.test(n) && nums.length) { out.don_chot = num(nums[nums.length - 1]); continue; }
      if (/^task\s*:/.test(n)) { if (val) tasks.push(val); continue; }
      tasks.push(line);
    }
    out.task = tasks.join('; ');
    const empty = [];
    if (!out.ly_do_chua_chot.trim()) empty.push(1);
    if (!out.cau_hoi_khach.trim()) empty.push(2);
    if (!out.san_pham_quan_tam.trim()) empty.push(3);
    if (!out.de_xuat.trim()) empty.push(4);
    if (!(out.cmt_rep || out.tin_rep || out.don_chot)) empty.push(5);
    out.muc_trong = empty.join(',');
    out.do_day_du = (5 - empty.length) / 5;
    return out;
  }

  // ---------- Đọc lệnh ----------
  function parseDayMonth(s, today) {
    const m = String(s).match(/(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?/);
    if (!m) return null;
    let y = m[3] ? +m[3] : +today.slice(0, 4);
    if (y < 100) y += 2000;
    if (!m[3]) { const cand = `${y}-${pad(m[2])}-${pad(m[1])}`; if (cand < addDays(today, -60)) y += 1; }
    return `${y}-${pad(m[2])}-${pad(m[1])}`;
  }
  function parseRange(s, today) {
    const parts = String(s).split(/\s*(?:-|đến|den|–|→)\s*(?=\d{1,2}\s*\/)/);
    const a = parseDayMonth(parts[0], today); if (!a) return null;
    const b = parts[1] ? parseDayMonth(parts[1], today) : a;
    return b && b >= a ? { from: a, to: b } : null;
  }
  function parseCommand(textIn, today) {
    const text = String(textIn || '').replace(/^\s*@\S+(\s+bot)?\s*/i, '').replace(/@sen\b/ig, '').trim();
    const n = norm(text);
    if (/bao cao cuoi ca/.test(n) || /^\s*(📊)/.test(text) && /bao cao/.test(n)) return { type: 'report', text };
    const segs = text.split(/\s+-\s+|\s*–\s*/).map(s => s.trim()).filter(Boolean);
    const nsegs = segs.map(norm);
    const idxPN = nsegs.findIndex(s => /^phep nam\b/.test(s));
    if (idxPN >= 0) {
      const rest = segs.slice(idxPN + 1);
      const range = rest.length ? parseRange(rest[0], today) : null;
      return { type: 'leave', name: segs.slice(0, idxPN).join(' '), range, reason: rest.slice(1).join(' - ') };
    }
    if (segs.length >= 2) {
      const last = nsegs[nsegs.length - 1];
      if (/^(bat dau|vao ca|checkin|check in)\b/.test(last)) return { type: 'in', name: segs.length >= 3 ? segs[0] : '', caText: segs.length >= 3 ? segs[1] : segs[0] };
      if (/^(ket ca|ket thuc ca|ket thuc|ra ca|checkout|check out)\b/.test(last)) return { type: 'out', name: segs.length >= 3 ? segs[0] : '', caText: segs.length >= 3 ? segs[1] : segs[0] };
    }
    let m;
    if ((m = n.match(/^huy don\s*#?(\d+)/))) return { type: 'cancel', id: m[1] };
    if (/^duyet het\b/.test(n)) return { type: 'approve_all' };
    if (/^duyet luong\b/.test(n) || n === 'duyet') return { type: 'payroll_ok' };
    if ((m = text.match(/^\s*(?:sửa|sua)\s+(?:lương|luong)\s*[:\-]?\s*([\s\S]*)$/i))) return { type: 'payroll_fix', note: m[1].trim() };
    if ((m = n.match(/^duyet\s*(?:don)?\s*#?(\d+)/))) return { type: 'approve', id: m[1] };
    if ((m = text.match(/^\s*(?:từ chối|tu choi)\s*(?:đơn|don)?\s*#?(\d+)\s*[:\-]?\s*([\s\S]*)$/i))) return { type: 'reject', id: m[1], note: m[2].trim() };
    if (/^(giup|help|huong dan|lenh)\b/.test(n)) return { type: 'help' };
    if (/^(id|zalo id)$/.test(n)) return { type: 'id' };
    if (/^don cho\b/.test(n)) return { type: 'q_pending' };
    if (/^thi truong\b|san pham hot/.test(n)) return { type: 'q_market', period: /thang/.test(n) ? 'month' : 'week' };
    if (/^cua toi\b|^cua em\b|^toi thang nay/.test(n)) return { type: 'q_me', period: /tuan/.test(n) ? 'week' : 'month' };
    if (/^hom nay\b/.test(n)) return { type: 'q_today' };
    if (/^hom qua\b/.test(n)) return { type: 'q_day', date: addDays(today, -1) };
    if ((m = n.match(/^ngay\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/))) return { type: 'q_day', date: parseDayMonth(m[1], today) };
    if (/^tuan nay\b/.test(n)) return { type: 'q_period', period: 'week' };
    if (/^tuan truoc\b/.test(n)) return { type: 'q_period', period: 'lastweek' };
    if (/^thang nay\b/.test(n)) return { type: 'q_period', period: 'month' };
    if (/^thang truoc\b/.test(n)) return { type: 'q_period', period: 'lastmonth' };
    if ((m = text.match(/^\s*(.+?)\s+(tháng này|thang nay|tuần này|tuan nay|tháng trước|thang truoc)\s*$/i))) {
      const p = norm(m[2]); return { type: 'q_person', name: m[1], period: p.startsWith('tuan') ? 'week' : (p.includes('truoc') ? 'lastmonth' : 'month') };
    }
    return { type: 'unknown' };
  }

  // ---------- Kỳ ----------
  function periodRange(period, today) {
    if (period === 'week') return { from: weekStart(today), to: today, label: 'tuần này' };
    if (period === 'lastweek') { const s = addDays(weekStart(today), -7); return { from: s, to: addDays(s, 6), label: 'tuần trước' }; }
    if (period === 'lastmonth') { const s = monthStart(addDays(monthStart(today), -1)); return { from: s, to: addDays(monthStart(today), -1), label: 'tháng ' + s.slice(5, 7) + '/' + s.slice(0, 4) }; }
    return { from: monthStart(today), to: today, label: 'tháng ' + today.slice(5, 7) + '/' + today.slice(0, 4) };
  }

  // ---------- Đơn phép ----------
  function leaveDaysApproved(d, ma_nv, from, to) {
    const set = {};
    d.don.filter(x => x.ma_nv === ma_nv && norm(x.trang_thai) === 'da duyet').forEach(x => {
      const paidN = x.so_ngay_co_luong === '' || x.so_ngay_co_luong == null ? Infinity : num(x.so_ngay_co_luong);
      eachDay(dateOf(x.tu_ngay), dateOf(x.den_ngay)).forEach((day, i) => {
        if (day >= from && day <= to) set[day] = i < paidN ? 'phep' : 'khong_luong';
      });
    });
    return set;
  }
  function annualLeaveUsed(d, ma_nv, year, excludeId) {
    return d.don.filter(x => x.ma_nv === ma_nv && norm(x.trang_thai) === 'da duyet' && String(x.ma_don) !== String(excludeId || ''))
      .reduce((s, x) => s + eachDay(dateOf(x.tu_ngay), dateOf(x.den_ngay)).filter(day => day.startsWith(year)).length, 0);
  }
  const annualQuota = (d, nv) => num(nv.phep_nam || d.cfg.PHEP_NAM_MAC_DINH);

  // ---------- Tổng hợp 1 người trong khoảng ngày ----------
  function personStats(d, nv, from, to) {
    const s = { ma_nv: nv.ma_nv, ten: shortName(nv), ho_ten: nv.ho_ten, so_ca: 0, cong: 0, ca_dung_gio: 0, phut_muon: 0, so_lan_muon: 0,
      phut_ot_thuong: 0, phut_le: 0, ngay_le_nghi: 0, phep: 0, khong_luong: 0, nghi: 0, cmt: 0, tin: 0, khach: 0, don: 0, doanh_so: 0,
      so_bao_cao: 0, do_day_du_tong: 0, don_ck: 0, flags: 0, days: [] };
    const leaves = leaveDaysApproved(d, nv.ma_nv, from, to);
    const start = nv.ngay_vao_lam ? (dateOf(nv.ngay_vao_lam) > from ? dateOf(nv.ngay_vao_lam) : from) : from;
    for (const day of eachDay(start, to)) {
      const row = d.ccByKey[day + '_' + nv.ma_nv];
      const bc = d.bcByKey[day + '_' + nv.ma_nv];
      const hol = d.holidays.has(day);
      const rec = { day, hol, row, bc, calc: null, kind: '' };
      if (row && (row.gio_vao || row.gio_ra)) {
        const c = calcRow(row, d); rec.calc = c; rec.kind = 'lam';
        s.so_ca++; s.cong += c.cong; if (!c.phut_muon && row.gio_vao) s.ca_dung_gio++;
        if (c.phut_muon) { s.so_lan_muon++; s.phut_muon += c.phut_muon; }
        if (hol) s.phut_le += c.phut_lam || (c.cong * d.cfg.GIO_CONG_CHUAN * 60);
        else s.phut_ot_thuong += c.phut_ot;
        if (c.flags.some(f => ['quên kết ca', 'thiếu check-in', 'nghi chấm hộ', 'OT cao', 'dưới 4h'].includes(f))) s.flags++;
      } else if (leaves[day]) { rec.kind = leaves[day]; if (leaves[day] === 'phep') s.phep++; else s.khong_luong++; }
      else if (hol) { rec.kind = 'le'; s.ngay_le_nghi++; }
      else { rec.kind = 'nghi'; s.nghi++; }
      if (bc) {
        s.so_bao_cao++; s.cmt += num(bc.cmt_rep); s.tin += num(bc.tin_rep); s.khach += num(bc.khach_tu_van);
        s.don += num(bc.don_chot); s.doanh_so += num(bc.doanh_so); if (num(bc.khach_tu_van)) s.don_ck += num(bc.don_chot);
        const empty = String(bc.muc_trong || '').split(',').filter(Boolean).length;
        s.do_day_du_tong += (5 - empty) / 5;
      }
      s.days.push(rec);
    }
    s.ty_le_chot = s.khach ? s.don_ck / s.khach : null;
    s.xu_ly = s.cmt + s.tin;
    return s;
  }

  // ---------- Lương tháng ----------
  function payroll(d, nv, ym, asOf) {
    const cfg = d.cfg;
    const from = ym + '-01', end = `${ym}-${pad(daysInMonth(ym))}`;
    const to = asOf && asOf < end ? asOf : end;
    const st = personStats(d, nv, from, to);
    const congChuan = daysInMonth(ym) - cfg.NGAY_NGHI_TUAN;
    const luong = num(nv.luong_cung);
    const donGia = luong / congChuan / cfg.GIO_CONG_CHUAN;
    const congTinh = st.cong + st.phep + st.ngay_le_nghi; // ngày lễ không đi làm vẫn hưởng lương
    const nghiVuot = Math.max(0, st.nghi - cfg.NGAY_NGHI_TUAN);
    const congLuong = Math.min(congTinh, congChuan);
    const congThem = to === end ? Math.max(0, congTinh - congChuan) : 0; // chỉ tính khi đủ tháng
    const gioOtThuong = st.phut_ot_thuong / 60, gioLe = st.phut_le / 60, gioNgayNghi = congThem * cfg.GIO_CONG_CHUAN;
    const luongTheoCong = luong / congChuan * congLuong;
    const otThuong = gioOtThuong * donGia * cfg.HE_SO_OT_THUONG;
    const otNghi = gioNgayNghi * donGia * cfg.HE_SO_OT_NGAY_NGHI;
    const otLe = gioLe * donGia * cfg.HE_SO_OT_LE;
    const m = +ym.slice(5, 7);
    const l13Months = String(cfg.LUONG13_THANG).split(',').map(x => +x.trim());
    const luong13 = l13Months.includes(m) ? luong / 4 : 0;
    const prevM = m === 1 ? 12 : m - 1;
    const quy13 = luong13 ? `Q${Math.ceil(prevM / 3)}/${m === 1 ? +ym.slice(0, 4) - 1 : ym.slice(0, 4)}` : '';
    const r = x => Math.round(x);
    return { ky: ym, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, cong_chuan: congChuan, cong: +st.cong.toFixed(1), phep_nam: st.phep, ngay_le: st.ngay_le_nghi,
      ngay_nghi_tuan: Math.min(st.nghi, cfg.NGAY_NGHI_TUAN), khong_phep: nghiVuot, khong_luong: st.khong_luong,
      cong_tinh_luong: +congLuong.toFixed(1), cong_them: +congThem.toFixed(1),
      luong_cung: luong, don_gia_gio: r(donGia), luong_theo_cong: r(luongTheoCong),
      gio_ot_thuong: +gioOtThuong.toFixed(2), tien_ot_thuong: r(otThuong), gio_ot_ngay_nghi: +gioNgayNghi.toFixed(2), tien_ot_ngay_nghi: r(otNghi),
      gio_ot_le: +gioLe.toFixed(2), tien_ot_le: r(otLe), luong_13: r(luong13), quy_13: quy13,
      thuc_linh: r(luongTheoCong) + r(otThuong) + r(otNghi) + r(otLe) + r(luong13), stats: st, tam_tinh: to !== end };
  }

  // ---------- Xếp loại ----------
  function scoreTeam(d, from, to) {
    const cfg = d.cfg;
    const list = sales(d).map(nv => personStats(d, nv, from, to));
    const days = eachDay(from, to).length;
    const expected = Math.max(1, days - cfg.NGAY_NGHI_TUAN * days / 30);
    const maxXL = Math.max(1, ...list.map(s => s.so_ca ? s.xu_ly / s.so_ca : 0));
    const maxDon = Math.max(1, ...list.map(s => s.so_ca ? s.don / s.so_ca : 0));
    list.forEach(s => {
      const nangSuat = s.so_ca ? (s.xu_ly / s.so_ca) / maxXL : 0;
      const ketQua = s.so_ca ? (s.don / s.so_ca) / maxDon : 0;
      const khongPhep = Math.max(0, s.nghi - cfg.NGAY_NGHI_TUAN * days / 30);
      const chuyenCan = Math.min(1, (s.cong + s.phep + s.ngay_le_nghi) / expected);
      const dungGio = s.so_ca ? s.ca_dung_gio / s.so_ca : 0;
      const baoCao = s.so_ca ? Math.min(1, s.do_day_du_tong / s.so_ca) : 0;
      s.diem_tp = { nang_suat: nangSuat * cfg.TS_NANG_SUAT, ket_qua: ketQua * cfg.TS_KET_QUA,
        chuyen_can: Math.max(0, chuyenCan * cfg.TS_CHUYEN_CAN - Math.floor(khongPhep) * cfg.TRU_DIEM_KHONG_PHEP),
        dung_gio: dungGio * cfg.TS_DUNG_GIO, bao_cao: baoCao * cfg.TS_BAO_CAO };
      s.diem = Math.round(Object.values(s.diem_tp).reduce((a, b) => a + b, 0));
      s.xep_loai = s.diem >= cfg.XL_A ? 'A' : s.diem >= cfg.XL_B ? 'B' : s.diem >= cfg.XL_C ? 'C' : 'D';
      s.ty_le_dung_gio = dungGio; s.ty_le_bao_cao = baoCao;
    });
    return list.sort((a, b) => b.diem - a.diem);
  }

  // ---------- Thị trường ----------
  function market(d, from, to) {
    const prod = {}, reason = {}, ideas = [], questions = {};
    const add = (map, raw, who) => {
      const k = norm(raw).replace(/^[-•*+\d.)\s]+/, '').trim(); if (!k || k.length < 2) return;
      if (!map[k]) map[k] = { label: raw.replace(/^[-•*+\s]+/, '').trim(), n: 0, who: new Set() };
      map[k].n++; map[k].who.add(who);
    };
    d.bc.forEach(b => {
      const day = dateOf(b.ngay); if (day < from || day > to) return;
      const who = shortName(d.nv.find(n => n.ma_nv === b.ma_nv));
      String(b.san_pham_quan_tam || '').split(/[\/,;\n]+/).forEach(x => add(prod, x, who));
      String(b.ly_do_chua_chot || '').split(/[;\n]+/).forEach(x => add(reason, x, who));
      String(b.cau_hoi_khach || '').split(/[;\n]+/).forEach(x => add(questions, x, who));
      String(b.de_xuat || '').split(/[;\n]+/).map(x => x.trim()).filter(Boolean).forEach(x => ideas.push({ who, day, text: x }));
    });
    const top = (map, k) => Object.values(map).sort((a, b) => b.n - a.n).slice(0, k).map(x => ({ label: x.label, n: x.n, who: [...x.who] }));
    return { products: top(prod, 10), reasons: top(reason, 8), questions: top(questions, 8), ideas: ideas.slice(-10) };
  }

  // ---------- Văn bản trả lời ----------
  function splitText(t, max = 1900) {
    if (t.length <= max) return [t];
    const parts = []; let cur = '';
    t.split('\n').forEach(line => { if ((cur + '\n' + line).length > max) { parts.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line; });
    if (cur) parts.push(cur);
    return parts.map((p, i) => `(${i + 1}/${parts.length})\n` + p);
  }
  function todayText(d, nowMs) {
    const L = local(nowMs), today = L.date;
    const lines = [`📍 HÔM NAY ${vnDate(today)} – ${L.hm}`];
    const rows = d.cc.filter(r => dateOf(r.ngay) === today);
    let don = 0, xl = 0;
    d.ca.forEach(ca => {
      const inCa = rows.filter(r => r.ma_ca === ca.ma_ca);
      if (!inCa.length && hmToMin(ca.gio_bat_dau) > L.min) return;
      const parts = inCa.map(r => {
        const nv = d.nv.find(n => n.ma_nv === r.ma_nv); const c = calcRow(r, d);
        let t = shortName(nv) + (c.phut_muon ? ` ⚠️muộn ${c.phut_muon}'` : ' ✅');
        if (r.gio_ra) t += ' (đã kết)'; else if (c.trang_thai === 'Quên kết ca') t += ' (quên kết ca)';
        return t;
      });
      const need = num(ca.so_nguoi_toi_thieu || 0);
      lines.push(`Ca ${shiftLabel(ca)}: ${parts.join(', ') || '— chưa có ai'}${need && inCa.length < need ? ` ❗thiếu ${need - inCa.length}` : ''}`);
    });
    const worked = new Set(rows.map(r => r.ma_nv));
    const leave = sales(d).filter(nv => leaveDaysApproved(d, nv.ma_nv, today, today)[today]).map(shortName);
    const notYet = sales(d).filter(nv => !worked.has(nv.ma_nv) && !leave.includes(shortName(nv))).map(nv => {
      const ca = d.ca.find(c => c.ma_ca === nv.ca_mac_dinh);
      return shortName(nv) + (ca ? ` (ca ${shiftLabel(ca)})` : '');
    });
    if (leave.length) lines.push('Phép năm: ' + leave.join(', '));
    if (notYet.length) lines.push('Chưa vào ca / nghỉ tuần: ' + notYet.join(', '));
    d.bc.filter(b => dateOf(b.ngay) === today).forEach(b => { don += num(b.don_chot); xl += num(b.cmt_rep) + num(b.tin_rep); });
    lines.push(`Đơn đã báo cáo: ${don} · Cmt+tin: ${money(xl)}`);
    const pend = d.don.filter(x => norm(x.trang_thai) === 'cho duyet').length;
    if (pend) lines.push(`📝 ${pend} đơn phép năm chờ duyệt`);
    return lines.join('\n');
  }
  function dayText(d, day) {
    const rows = d.cc.filter(r => dateOf(r.ngay) === day);
    const lines = [`🗓 TỔNG KẾT NGÀY ${vnDate(day)}`];
    let don = 0, cmt = 0, tin = 0, khach = 0;
    const muon = [], thieuBC = [], co = [];
    rows.forEach(r => {
      const nv = d.nv.find(n => n.ma_nv === r.ma_nv); const c = calcRow(r, d); const bc = d.bcByKey[day + '_' + r.ma_nv];
      if (c.phut_muon) muon.push(`${shortName(nv)} ${c.phut_muon}'`);
      if (!bc) thieuBC.push(shortName(nv));
      c.flags.filter(f => ['quên kết ca', 'thiếu check-in', 'nghi chấm hộ', 'OT cao'].includes(f)).forEach(f => co.push(`${shortName(nv)}: ${f}`));
    });
    d.bc.filter(b => dateOf(b.ngay) === day).forEach(b => { don += num(b.don_chot); cmt += num(b.cmt_rep); tin += num(b.tin_rep); khach += num(b.khach_tu_van); });
    lines.push(`Đi làm: ${new Set(rows.map(r => r.ma_nv)).size}/${sales(d).length} người`);
    lines.push(`Đơn chốt: ${don} · Cmt: ${money(cmt)} · Tin: ${money(tin)}${khach ? ` · Tỷ lệ chốt: ${Math.round(don / khach * 100)}%` : ''}`);
    const per = sales(d).map(nv => { const b = d.bcByKey[day + '_' + nv.ma_nv]; return b ? `${shortName(nv)} ${num(b.don_chot)}` : null; }).filter(Boolean);
    if (per.length) lines.push('Đơn theo người: ' + per.join(' · '));
    if (muon.length) lines.push('⚠️ Muộn: ' + muon.join(', '));
    if (thieuBC.length) lines.push('📋 Thiếu báo cáo: ' + thieuBC.join(', '));
    if (co.length) lines.push('🚩 ' + co.join('; '));
    const mk = market(d, day, day);
    if (mk.products.length) lines.push('🌱 Được hỏi nhiều: ' + mk.products.slice(0, 5).map(p => p.label).join(', '));
    return lines.join('\n');
  }
  function periodText(d, from, to, label) {
    const list = scoreTeam(d, from, to);
    const lines = [`🏆 XẾP HẠNG ${label.toUpperCase()} (${vnDate(from)}–${vnDate(to)})`];
    list.forEach((s, i) => lines.push(`${i + 1}. ${s.ten} – ${s.xep_loai} (${s.diem}đ) · ${s.don} đơn · ${s.cong} công · muộn ${s.so_lan_muon} · nghỉ ${s.nghi}`));
    const don = list.reduce((a, s) => a + s.don, 0), xl = list.reduce((a, s) => a + s.xu_ly, 0);
    lines.push(`Tổng: ${don} đơn · ${money(xl)} cmt+tin`);
    return lines.join('\n');
  }
  function personText(d, nv, from, to, label) {
    const list = scoreTeam(d, from, to);
    const s = list.find(x => x.ma_nv === nv.ma_nv) || personStats(d, nv, from, to);
    const ym = to.slice(0, 7); const p = payroll(d, nv, ym, to);
    const yr = to.slice(0, 4); const used = annualLeaveUsed(d, nv.ma_nv, yr);
    return [`👤 ${nv.ho_ten} – ${label}`,
      s.xep_loai ? `Xếp loại: ${s.xep_loai} (${s.diem}đ)` : '',
      `Công: ${s.cong} · Ca: ${s.so_ca} · Đúng giờ: ${s.ca_dung_gio}/${s.so_ca}`,
      `Nghỉ tuần: ${s.nghi} · Phép năm đã dùng ${yr}: ${used}/${annualQuota(d, nv)}`,
      `Đơn chốt: ${s.don} · Cmt+tin: ${money(s.xu_ly)}${s.ty_le_chot != null ? ` · Tỷ lệ chốt ${Math.round(s.ty_le_chot * 100)}%` : ''}`,
      `Báo cáo: ${s.so_bao_cao}/${s.so_ca} ca`,
      `OT ngày thường: ${p.gio_ot_thuong}h${p.gio_ot_le ? ` · OT lễ: ${p.gio_ot_le}h` : ''}`,
      `Lương ${p.tam_tinh ? 'tạm tính' : ''} T${ym.slice(5)}: ${money(p.thuc_linh)}đ`].filter(Boolean).join('\n');
  }
  function marketText(d, from, to, label) {
    const mk = market(d, from, to);
    const lines = [`🌱 THỊ TRƯỜNG ${label.toUpperCase()}`];
    if (mk.products.length) { lines.push('Sản phẩm được hỏi nhiều:'); mk.products.slice(0, 8).forEach((p, i) => lines.push(`${i + 1}. ${p.label} (${p.n} lần)`)); }
    if (mk.reasons.length) { lines.push('Lý do khách chưa chốt:'); mk.reasons.slice(0, 5).forEach(p => lines.push(`• ${p.label} (${p.n})`)); }
    if (mk.questions.length) { lines.push('Khách hay hỏi:'); mk.questions.slice(0, 4).forEach(p => lines.push(`• ${p.label} (${p.n})`)); }
    if (mk.ideas.length) { lines.push('Góp ý mới:'); mk.ideas.slice(-4).forEach(x => lines.push(`• ${x.who}: ${x.text}`)); }
    if (lines.length === 1) lines.push('Chưa có dữ liệu báo cáo.');
    return lines.join('\n');
  }
  function pendingText(d) {
    const list = d.don.filter(x => norm(x.trang_thai) === 'cho duyet');
    if (!list.length) return '✅ Không có đơn phép năm nào chờ duyệt.';
    return ['📝 ĐƠN CHỜ DUYỆT'].concat(list.map(x => `#${x.ma_don} ${x.ho_ten}: ${vnDate(dateOf(x.tu_ngay))}${x.den_ngay && dateOf(x.den_ngay) !== dateOf(x.tu_ngay) ? '–' + vnDate(dateOf(x.den_ngay)) : ''} (${x.so_ngay} ngày) – ${x.ly_do || ''}`))
      .concat(['→ "duyệt [số]", "duyệt hết" hoặc "từ chối [số] lý do"']).join('\n');
  }
  function leaveRequestText(d, don) {
    const nv = d.nv.find(n => n.ma_nv === don.ma_nv);
    const yr = dateOf(don.tu_ngay).slice(0, 4);
    const used = annualLeaveUsed(d, don.ma_nv, yr, don.ma_don);
    const quota = annualQuota(d, nv);
    const after = used + num(don.so_ngay);
    const ca = d.ca.find(c => c.ma_ca === nv.ca_mac_dinh);
    let coverage = '';
    if (ca) {
      const same = sales(d).filter(n => n.ca_mac_dinh === ca.ma_ca);
      const off = same.filter(n => n.ma_nv !== nv.ma_nv && Object.keys(leaveDaysApproved(d, n.ma_nv, dateOf(don.tu_ngay), dateOf(don.den_ngay))).length);
      coverage = `Ca ${shiftLabel(ca)} hôm đó: còn ${same.length - 1 - off.length}/${same.length} người`;
    }
    return [`📝 ĐƠN PHÉP NĂM #${don.ma_don} – ${don.ho_ten}`,
      `Ngày: ${vnDate(dateOf(don.tu_ngay))}${dateOf(don.den_ngay) !== dateOf(don.tu_ngay) ? '–' + vnDate(dateOf(don.den_ngay)) : ''} (${don.so_ngay} ngày)${don.gap ? ' ⚡gấp' : ''}`,
      `Lý do: ${don.ly_do || '(không ghi)'}`,
      `Phép năm ${yr}: đã dùng ${used}/${quota} → sau đơn này ${after}/${quota} ${after > quota ? '❗vượt ' + (after - quota) + ' ngày (tính không lương)' : '✅'}`,
      coverage,
      `→ Trả lời: "duyệt ${don.ma_don}" hoặc "từ chối ${don.ma_don} + lý do"`].filter(Boolean).join('\n');
  }
  function payrollMsg(rows, ky) {
    const lines = [`💰 LƯƠNG THÁNG ${ky.slice(5)}/${ky.slice(0, 4)} – chờ duyệt`];
    let tong = 0;
    rows.forEach(r => { tong += num(r.thuc_linh); lines.push(`${String(r.ho_ten).split(' ').pop()}: ${r.cong}/${r.cong_chuan} công · OT ${num(r.gio_ot_thuong) + num(r.gio_ot_le) + num(r.gio_ot_ngay_nghi)}h${num(r.luong_13) ? ' · L13 ' + money(r.luong_13) : ''} · ${r.xep_loai || ''} → ${money(r.thuc_linh)}`); });
    lines.push(`Tổng quỹ lương: ${money(tong)}đ`);
    lines.push('→ Trả lời "duyệt lương" hoặc "sửa lương: ghi chú"');
    return lines.join('\n');
  }
  const HELP_SALE = ['🌸 Lệnh của Sen (nhớ @Sen ở đầu tin):',
    '• Tên - ca - bắt đầu  (vd: Lan - 14-22 - bắt đầu)',
    '• Tên - ca - kết ca',
    '• Dán "📊 BÁO CÁO CUỐI CA…" sau khi kết ca',
    '• Tên - phép năm - 20/12-21/12 - lý do',
    '• huỷ đơn [số]',
    '• của tôi (tháng này) / của tôi tuần này'].join('\n');
  const HELP_BOSS = HELP_SALE + '\n\nDành cho sếp/quản lý:\n• hôm nay · hôm qua · ngày 10/12\n• tuần này · tuần trước · tháng này · tháng trước\n• [tên] tháng này\n• thị trường · thị trường tháng\n• đơn chờ · duyệt [số] · duyệt hết · từ chối [số] lý do\n• duyệt lương · sửa lương: ghi chú';

  // ================= XỬ LÝ 1 TIN NHẮN =================
  // ev = {zalo_id, ten_zalo, chat_id, chat_type, text, ms, message_id}
  function handleMessage(d, ev) {
    const acts = [];
    const L = local(ev.ms), today = L.date, nowStr = L.str;
    const isGroup = norm(ev.chat_type) !== 'private' && norm(ev.chat_type) !== 'user' && String(ev.chat_id) !== String(ev.zalo_id);
    // Bỏ phần @tên bot (Zalo chèn "@Tên Bot" vào đầu tin khi nhắc bot trong nhóm)
    const stripBot = t => { t = String(t || '');
      String(d.cfg.TEN_BOT_ZALO || '').split(',').map(x => x.trim()).filter(Boolean)
        .forEach(nm => { t = t.replace(new RegExp('@\\s*' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), ' '); });
      return t.trim(); };
    let cmd = parseCommand(stripBot(ev.text), today);
    if (cmd.type === 'unknown' && /^\s*@/.test(String(ev.text))) {
      for (let k = 1; k <= 4 && cmd.type === 'unknown'; k++) {
        const cand = String(ev.text).replace(new RegExp('^\\s*@(?:\\S+[ \\t]+){' + k + '}'), '');
        if (cand !== String(ev.text)) cmd = parseCommand(cand, today);
      }
    }
    const nv = d.nv.find(n => String(n.zalo_id) === String(ev.zalo_id) && norm(n.trang_thai || '') !== 'nghi viec');
    const send = (chat, text) => splitText(text).forEach(t => acts.push({ _op: 'send', chat_id: String(chat), text: t }));
    const reply = text => send(ev.chat_id, text);
    const group = text => send(d.cfg.GROUP_CHAT_ID || ev.chat_id, text);
    const dmBoss = text => { const ids = d.cfg.BOSS_CHAT_ID ? [d.cfg.BOSS_CHAT_ID] : bossList(d).map(b => b.zalo_id); ids.forEach(id => send(id, text)); };
    const dm = (zid, text) => send(zid, text);
    const log = (kq) => acts.push({ _op: 'write', _sheet: 'LOG_ZALO', thoi_gian: nowStr, zalo_id: ev.zalo_id, ten_zalo: ev.ten_zalo, chat_id: ev.chat_id,
      loai_chat: isGroup ? 'Nhóm' : 'Riêng', loai_lenh: cmd.type, noi_dung: String(ev.text).slice(0, 1500), ket_qua: kq, message_id: ev.message_id || '' });
    const writeCC = row => acts.push(Object.assign({ _op: 'write', _sheet: 'CHAM_CONG' }, row));
    const done = (kq) => { log(kq); return acts; };

    if (cmd.type === 'unknown') { log('bỏ qua'); return acts; }
    if (cmd.type === 'id') { reply(`Zalo ID của bạn: ${ev.zalo_id}\nChat ID: ${ev.chat_id}`); return done('id'); }
    if (!nv) { reply(`🌸 Sen chưa có bạn ${ev.ten_zalo || ''} trong danh sách nhân viên.\nZalo ID: ${ev.zalo_id}\nNhờ quản lý thêm vào bảng NHAN_VIEN nhé.`); return done('người lạ'); }
    const me = shortName(nv);
    const nameFlag = (typed) => { const t = norm(typed); if (!t) return false; return !(norm(nv.ho_ten).includes(t) || t.includes(norm(shortName(nv))) || norm(nv.ten_goi || '').includes(t)); };
    const key = today + '_' + nv.ma_nv;
    const cur = d.ccByKey[key];
    const mgr = isManager(nv), boss = isBoss(nv);

    switch (cmd.type) {
      case 'help': reply(mgr ? HELP_BOSS : HELP_SALE); return done('help');
      case 'in': {
        const ca = matchShift(cmd.caText, d);
        if (!ca) { reply(`❓ ${me} ơi, Sen chưa hiểu ca "${cmd.caText}". Các ca: ${d.ca.map(shiftLabel).join(', ')}.\nVí dụ: ${me} - 14-22 - bắt đầu`); return done('sai ca'); }
        if (cur && cur.gio_vao) { reply(`ℹ️ ${me} đã vào ca ${shiftLabel(d.ca.find(c => c.ma_ca === cur.ma_ca))} lúc ${hmOf(cur.gio_vao)} rồi nhé.`); return done('trùng'); }
        const row = { key, ngay: today, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, ma_ca: ca.ma_ca, doi_ca: ca.ma_ca !== nv.ca_mac_dinh ? 'x' : '',
          gio_vao: nowStr, gio_ra: '', co: nameFlag(cmd.name) ? 'nghi chấm hộ' : '', ghi_chu: '', sua_tay: '' };
        const c = calcRow(row, d);
        Object.assign(row, { phut_muon: c.phut_muon, trang_thai: 'Đang làm', phut_lam: '', phut_ot: '', cong: '' });
        writeCC(row);
        d.ccByKey[key] = row; d.cc.push(row);
        const leaveToday = leaveDaysApproved(d, nv.ma_nv, today, today)[today];
        reply(`${c.phut_muon ? '⚠️' : '✅'} ${me} vào ca ${shiftLabel(ca)}${row.doi_ca ? ' (đổi ca)' : ''} lúc ${L.hm}${c.phut_muon ? ` – muộn ${c.phut_muon} phút` : ' – đúng giờ'}${row.co ? '\n🚩 Tên trong tin khác tên đăng ký, Sen đã ghi chú để quản lý xem.' : ''}${leaveToday ? '\nℹ️ Hôm nay bạn có đơn phép năm đã duyệt – Sen vẫn tính đi làm.' : ''}`);
        return done('check-in');
      }
      case 'out': {
        let row = cur;
        if (!row || !row.gio_vao) {
          const ca = matchShift(cmd.caText, d) || d.ca.find(c => c.ma_ca === nv.ca_mac_dinh);
          row = Object.assign({}, cur || {}, { key, ngay: today, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, ma_ca: ca ? ca.ma_ca : '', gio_vao: '', gio_ra: nowStr, co: 'thiếu check-in', sua_tay: '' });
          writeCC(Object.assign(row, { trang_thai: 'Thiếu check-in' }));
          reply(`⚠️ ${me}: Sen không thấy tin "bắt đầu" hôm nay. Đã ghi giờ kết ca ${L.hm} và gắn cờ để quản lý kiểm tra.`);
          return done('check-out thiếu check-in');
        }
        if (row.gio_ra) { reply(`ℹ️ ${me} đã kết ca lúc ${hmOf(row.gio_ra)} rồi nhé.`); return done('trùng'); }
        row = Object.assign({}, row, { gio_ra: nowStr });
        if (nameFlag(cmd.name) && !String(row.co).includes('nghi chấm hộ')) row.co = [row.co, 'nghi chấm hộ'].filter(Boolean).join(',');
        const c = calcRow(row, d);
        Object.assign(row, { phut_lam: c.phut_lam, phut_muon: c.phut_muon, phut_ve_som: c.phut_ve_som, phut_ot: c.phut_ot, cong: c.cong, trang_thai: c.trang_thai });
        writeCC(row); d.ccByKey[key] = row;
        const hasBC = !!d.bcByKey[key];
        reply(`🔚 ${me} kết ca lúc ${L.hm} · làm ${fmtH(c.phut_lam)} → ${c.cong} công${c.phut_ot ? ` · OT ${fmtH(c.phut_ot)}` : ''}${c.cong < 1 ? `\n⚠️ Chưa đủ ${d.cfg.GIO_CONG_CHUAN} tiếng` : ''}${hasBC ? '\n📋 Đã có báo cáo cuối ca. Cảm ơn bạn!' : '\n⏳ Sen chờ báo cáo cuối ca nhé.'}`);
        return done('check-out');
      }
      case 'report': {
        const p = parseReport(cmd.text);
        const shiftRow = cur || {};
        const row = Object.assign({ _op: 'write', _sheet: 'BAO_CAO', key, ngay: today, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, ma_ca: shiftRow.ma_ca || nv.ca_mac_dinh,
          thoi_gian_gui: nowStr }, p, { noi_dung_goc: String(cmd.text).slice(0, 3000) });
        delete row.do_day_du;
        acts.push(row); d.bcByKey[key] = row;
        if (!cur || !cur.gio_vao) writeCC(Object.assign({}, cur || { key, ngay: today, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, ma_ca: nv.ca_mac_dinh, gio_vao: '', gio_ra: '' }, { co: [cur && cur.co, 'thiếu check-in'].filter(Boolean).join(',') }));
        const empty = p.muc_trong ? p.muc_trong.split(',') : [];
        reply(`📋 Đã nhận báo cáo của ${me}: ${p.don_chot} đơn · ${money(p.cmt_rep + p.tin_rep)} cmt+tin${p.khach_tu_van ? ` · chốt ${Math.round(p.don_chot / p.khach_tu_van * 100)}%` : ''}${empty.length ? `\n⚠️ Còn trống mục ${empty.join(', ')} – bổ sung giúp Sen nhé (gửi lại cả báo cáo).` : '\n✅ Đầy đủ 5 mục.'}${cur && cur.gio_vao && !cur.gio_ra ? '\n⏳ Nhớ gửi "kết ca" khi về nhé.' : ''}`);
        return done('báo cáo');
      }
      case 'leave': {
        if (!cmd.range) { reply(`❓ ${me} ơi, ghi ngày giúp Sen nhé. Ví dụ: ${me} - phép năm - 20/12-21/12 - về quê`); return done('sai ngày'); }
        const days = eachDay(cmd.range.from, cmd.range.to).length;
        if (days > 30) { reply('❓ Khoảng ngày quá dài, kiểm tra lại giúp Sen.'); return done('sai ngày'); }
        const id = Math.max(0, ...d.don.map(x => num(x.ma_don))) + 1;
        const yr = cmd.range.from.slice(0, 4);
        const remain = Math.max(0, annualQuota(d, nv) - annualLeaveUsed(d, nv.ma_nv, yr));
        const don = { _op: 'write', _sheet: 'DON_PHEP', ma_don: id, ngay_tao: nowStr, ma_nv: nv.ma_nv, ho_ten: nv.ho_ten, tu_ngay: cmd.range.from, den_ngay: cmd.range.to,
          so_ngay: days, ly_do: cmd.reason || '', trang_thai: 'Chờ duyệt', nguoi_duyet: '', thoi_gian_duyet: '', ghi_chu_duyet: '', so_ngay_co_luong: '',
          gap: cmd.range.from <= addDays(today, 1) ? 'x' : '', da_nhac: '' };
        acts.push(don); d.don.push(don);
        reply(`📝 Đã nhận đơn phép năm #${id} của ${me} (${vnDate(cmd.range.from)}${days > 1 ? '–' + vnDate(cmd.range.to) : ''}, ${days} ngày). Đang chờ sếp duyệt.${days > remain ? `\n⚠️ Quỹ phép năm còn ${remain} ngày – phần vượt sẽ tính không lương nếu được duyệt.` : ''}`);
        dmBoss(leaveRequestText(d, don));
        return done('đơn phép');
      }
      case 'cancel': {
        const don = d.don.find(x => String(x.ma_don) === cmd.id);
        if (!don || (don.ma_nv !== nv.ma_nv && !mgr)) { reply(`❓ Không tìm thấy đơn #${cmd.id} của ${me}.`); return done('huỷ lỗi'); }
        if (dateOf(don.tu_ngay) <= today && !mgr) { reply(`⚠️ Đơn #${cmd.id} đã tới ngày nghỉ, nhờ quản lý huỷ giúp.`); return done('huỷ lỗi'); }
        acts.push(Object.assign({ _op: 'write', _sheet: 'DON_PHEP' }, don, { trang_thai: 'Đã huỷ', ghi_chu_duyet: `huỷ bởi ${me} ${nowStr}` }));
        reply(`🗑 Đã huỷ đơn phép năm #${cmd.id}.`);
        if (norm(don.trang_thai) === 'cho duyet') dmBoss(`ℹ️ ${don.ho_ten} đã huỷ đơn #${cmd.id}.`);
        return done('huỷ đơn');
      }
      case 'approve': case 'reject': case 'approve_all': {
        if (!boss && !(mgr && String(d.cfg.QUAN_LY_DUOC_DUYET || '') === 'x')) { reply('⛔ Chỉ sếp mới duyệt được đơn.'); return done('không quyền'); }
        const list = cmd.type === 'approve_all' ? d.don.filter(x => norm(x.trang_thai) === 'cho duyet') : d.don.filter(x => String(x.ma_don) === cmd.id);
        if (!list.length) { reply(cmd.type === 'approve_all' ? '✅ Không còn đơn chờ duyệt.' : `❓ Không thấy đơn #${cmd.id}.`); return done('không có đơn'); }
        const res = [];
        list.forEach(don => {
          if (norm(don.trang_thai) !== 'cho duyet') { res.push(`#${don.ma_don} đang ở trạng thái "${don.trang_thai}"`); return; }
          const ok = cmd.type !== 'reject';
          const staff = d.nv.find(n => n.ma_nv === don.ma_nv);
          const remain = Math.max(0, annualQuota(d, staff) - annualLeaveUsed(d, don.ma_nv, dateOf(don.tu_ngay).slice(0, 4), don.ma_don));
          const upd = Object.assign({ _op: 'write', _sheet: 'DON_PHEP' }, don, { trang_thai: ok ? 'Đã duyệt' : 'Từ chối', nguoi_duyet: nv.ho_ten, thoi_gian_duyet: nowStr,
            ghi_chu_duyet: cmd.note || '', so_ngay_co_luong: ok ? Math.min(num(don.so_ngay), remain) : '' });
          acts.push(upd); Object.assign(don, upd);
          group(ok ? `✅ Đơn phép năm #${don.ma_don} của ${shortName(staff)} (${vnDate(dateOf(don.tu_ngay))}${num(don.so_ngay) > 1 ? '–' + vnDate(dateOf(don.den_ngay)) : ''}) đã được duyệt.${num(don.so_ngay) > remain ? ` ${num(don.so_ngay) - remain} ngày vượt quỹ tính không lương.` : ''}`
            : `❌ Đơn phép năm #${don.ma_don} của ${shortName(staff)} không được duyệt${cmd.note ? ': ' + cmd.note : ''}.`);
          res.push(`#${don.ma_don} ${ok ? 'đã duyệt' : 'đã từ chối'}`);
        });
        if (!isGroup || norm(ev.chat_id) !== norm(d.cfg.GROUP_CHAT_ID)) reply('👍 ' + res.join(' · '));
        return done('duyệt đơn');
      }
      case 'payroll_ok': case 'payroll_fix': {
        if (!boss) { reply('⛔ Chỉ sếp mới duyệt được lương.'); return done('không quyền'); }
        const pend = d.luong.filter(r => norm(r.trang_thai) === 'cho duyet');
        if (!pend.length) { reply('ℹ️ Hiện không có bảng lương nào chờ duyệt.'); return done('không có'); }
        const ky = pend.map(r => r.ky).sort().pop();
        pend.filter(r => r.ky === ky).forEach(r => acts.push(Object.assign({ _op: 'write', _sheet: 'BANG_LUONG' }, r,
          cmd.type === 'payroll_ok' ? { trang_thai: 'Đã duyệt', nguoi_duyet: nv.ho_ten, thoi_gian_duyet: nowStr } : { trang_thai: 'Cần sửa', ghi_chu_sep: cmd.note })));
        if (cmd.type === 'payroll_ok') reply(`✅ Đã duyệt lương tháng ${ky.slice(5)}/${ky.slice(0, 4)}. Bảng lương đã được khoá.`);
        else reply('✍️ Sen đã chuyển ghi chú cho quản lý.');
        activeStaff(d).filter(n => norm(n.vai_tro) === 'quan ly').forEach(q => dm(q.zalo_id, cmd.type === 'payroll_ok'
          ? `✅ Sếp đã duyệt lương tháng ${ky.slice(5)}/${ky.slice(0, 4)}. Có thể in bảng lương.` : `✍️ Sếp yêu cầu sửa lương tháng ${ky.slice(5)}: ${cmd.note}`));
        return done('duyệt lương');
      }
      case 'q_me': {
        const r = periodRange(cmd.period, today);
        const text = personText(d, nv, r.from, r.to, r.label);
        if (isGroup) { dm(nv.zalo_id, text); reply(`📬 Sen đã gửi riêng cho ${me}. (Chưa nhận được thì nhắn riêng cho Sen 1 tin rồi hỏi lại nhé.)`); }
        else reply(text);
        return done('xem của tôi');
      }
    }
    // ----- Báo cáo cho sếp/quản lý -----
    if (!mgr) { reply('⛔ Lệnh này dành cho sếp/quản lý. Gõ "@Sen giúp" để xem lệnh của bạn.'); return done('không quyền'); }
    let text = '', sensitive = false;
    switch (cmd.type) {
      case 'q_today': text = todayText(d, ev.ms); break;
      case 'q_day': text = cmd.date ? dayText(d, cmd.date) : '❓ Ngày không hợp lệ'; break;
      case 'q_period': { const r = periodRange(cmd.period, today); text = periodText(d, r.from, r.to, r.label); sensitive = true; break; }
      case 'q_person': {
        const t = norm(cmd.name);
        const who = activeStaff(d).find(n => norm(shortName(n)) === t) || activeStaff(d).find(n => norm(n.ho_ten).includes(t));
        if (!who) { text = `❓ Không tìm thấy nhân viên "${cmd.name}".`; break; }
        const r = periodRange(cmd.period, today); text = personText(d, who, r.from, r.to, r.label); sensitive = true; break;
      }
      case 'q_market': { const r = periodRange(cmd.period, today); text = marketText(d, r.from, r.to, r.label); break; }
      case 'q_pending': text = pendingText(d); break;
      default: text = 'Sen chưa hiểu lệnh này. Gõ "@Sen giúp" nhé.';
    }
    if (sensitive && isGroup) { dm(nv.zalo_id, text); reply(`📬 Sen đã gửi riêng cho ${me}.`); }
    else reply(text);
    return done(cmd.type);
  }

  // ================= LỊCH TỰ ĐỘNG (chạy theo các mốc cố định trong ngày) =================
  function handleTick(d, nowMs, stepMin = 15) {
    const acts = [];
    const L = local(nowMs), today = L.date, nowStr = L.str;
    const cfg = d.cfg;
    const send = (chat, text) => { if (!chat) return; splitText(text).forEach(t => acts.push({ _op: 'send', chat_id: String(chat), text: t })); };
    const group = text => send(cfg.GROUP_CHAT_ID, text);
    const dmBoss = text => { const ids = cfg.BOSS_CHAT_ID ? [cfg.BOSS_CHAT_ID] : bossList(d).map(b => b.zalo_id); ids.forEach(id => send(id, text)); };
    const inWin = target => target != null && L.min >= target && L.min < target + stepMin;
    const addFlag = (row, f) => [row.co, f].filter(Boolean).join(',');

    // 1. Nhắc đầu ca
    d.ca.forEach(ca => {
      if (!inWin(hmToMin(ca.gio_bat_dau) + cfg.NHAC_DAU_CA_SAU_PHUT)) return;
      const rows = d.cc.filter(r => dateOf(r.ngay) === today && r.ma_ca === ca.ma_ca && r.gio_vao);
      const names = rows.map(r => { const c = calcRow(r, d); return shortName(d.nv.find(n => n.ma_nv === r.ma_nv)) + (c.phut_muon ? ` (muộn ${c.phut_muon}')` : ''); });
      const usual = sales(d).filter(n => n.ca_mac_dinh === ca.ma_ca && !d.ccByKey[today + '_' + n.ma_nv]).map(shortName);
      const need = num(ca.so_nguoi_toi_thieu || 0);
      group(`⏰ Ca ${shiftLabel(ca)} đã bắt đầu ${cfg.NHAC_DAU_CA_SAU_PHUT}'\nĐang trong ca (${names.length}${need ? '/' + need : ''}): ${names.join(', ') || 'chưa có ai'}${usual.length ? `\nChưa thấy: ${usual.join(', ')} (nghỉ tuần/đổi ca thì bỏ qua nhé)` : ''}${need && names.length < need ? '\n❗Ca đang thiếu người' : ''}`);
    });
    // 2. Tự đóng ca quên kết ca
    d.cc.filter(r => r.gio_vao && !r.gio_ra && norm(r.trang_thai) !== 'quen ket ca').forEach(r => {
      const ca = d.ca.find(c => c.ma_ca === r.ma_ca); if (!ca) return;
      const endMs = parseDT(dateOf(r.ngay) + ' ' + ca.gio_ket_thuc) + cfg.TU_DONG_DONG_SAU_GIO * 3600000;
      if (nowMs >= endMs) {
        acts.push(Object.assign({ _op: 'write', _sheet: 'CHAM_CONG' }, r, { trang_thai: 'Quên kết ca', cong: cfg.CONG_QUEN_KET_CA, phut_ot: 0, co: addFlag(r, 'quên kết ca') }));
        r.trang_thai = 'Quên kết ca';
        group(`🔔 ${shortName(d.nv.find(n => n.ma_nv === r.ma_nv))} chưa gửi "kết ca" ca ${shiftLabel(ca)} ngày ${vnDate(dateOf(r.ngay))}. Sen tạm tính ${cfg.CONG_QUEN_KET_CA} công, quản lý sẽ kiểm tra lại.`);
      }
    });
    // 3. Nhắc báo cáo cuối ca
    d.cc.filter(r => dateOf(r.ngay) === today && r.gio_ra && !String(r.co).includes('da_nhac_bc') && !d.bcByKey[r.key || today + '_' + r.ma_nv]).forEach(r => {
      if (nowMs - parseDT(r.gio_ra) >= cfg.NHAC_BAO_CAO_SAU_PHUT * 60000) {
        acts.push(Object.assign({ _op: 'write', _sheet: 'CHAM_CONG' }, r, { co: addFlag(r, 'da_nhac_bc') }));
        group(`📋 ${shortName(d.nv.find(n => n.ma_nv === r.ma_nv))} ơi, Sen chưa nhận được báo cáo cuối ca hôm nay nhé.`);
      }
    });
    // 4. Đơn phép chờ quá lâu
    d.don.filter(x => norm(x.trang_thai) === 'cho duyet' && !x.da_nhac && nowMs - parseDT(x.ngay_tao) >= cfg.NHAC_DON_SAU_GIO * 3600000).forEach(x => {
      acts.push(Object.assign({ _op: 'write', _sheet: 'DON_PHEP' }, x, { da_nhac: nowStr }));
      dmBoss('⏳ Nhắc sếp: đơn này đã chờ hơn ' + cfg.NHAC_DON_SAU_GIO + ' tiếng\n' + leaveRequestText(d, x));
    });
    // 5. Bảng lương chờ gửi sếp
    const pend = d.luong.filter(r => norm(r.trang_thai) === 'cho duyet' && !r.da_gui_sep);
    [...new Set(pend.map(r => r.ky))].forEach(ky => {
      const rows = pend.filter(r => r.ky === ky);
      dmBoss(payrollMsg(rows, ky));
      rows.forEach(r => acts.push(Object.assign({ _op: 'write', _sheet: 'BANG_LUONG' }, r, { da_gui_sep: nowStr })));
    });
    // 6. Tổng kết ngày / tuần / tháng
    if (inWin(hmToMin(cfg.GIO_TONG_KET_NGAY))) {
      let t = dayText(d, today);
      const p = d.don.filter(x => norm(x.trang_thai) === 'cho duyet').length; if (p) t += `\n📝 ${p} đơn phép năm chờ duyệt – gõ "đơn chờ"`;
      dmBoss(t);
    }
    if (L.dow === 1 && inWin(hmToMin(cfg.GIO_TONG_KET_TUAN))) { const r = periodRange('lastweek', today); dmBoss(periodText(d, r.from, r.to, r.label) + '\n\n' + marketText(d, r.from, r.to, r.label)); }
    if (today.endsWith('-01') && inWin(hmToMin(cfg.GIO_TONG_KET_THANG))) { const r = periodRange('lastmonth', today); dmBoss(periodText(d, r.from, r.to, r.label)); }
    return acts;
  }

  return { norm, num, money, local, parseDT, dateOf, hmOf, addDays, eachDay, daysInMonth, vnDate, fmtH, monthStart, weekStart,
    DEFAULT_CFG, cfgFrom, prep, sales, activeStaff, shortName, matchShift, shiftLabel, calcRow, parseReport, parseCommand, periodRange,
    leaveDaysApproved, annualLeaveUsed, annualQuota, personStats, payroll, scoreTeam, market,
    todayText, dayText, periodText, personText, marketText, pendingText, leaveRequestText, payrollMsg, handleMessage, handleTick, splitText };
})();

const HEADERS = {"NHAN_VIEN":["ma_nv","ho_ten","ten_goi","zalo_id","vai_tro","ca_mac_dinh","luong_cung","phep_nam","ngay_vao_lam","trang_thai","ghi_chu"],"CA_LAM":["ma_ca","ten_ca","gio_bat_dau","gio_ket_thuc","an_han_phut","nghi_giua_ca_phut","so_nguoi_toi_thieu","bi_danh"],"NGAY_LE":["ngay","ten_le","ghi_chu"],"CAU_HINH":["khoa","gia_tri","mo_ta"],"CHAM_CONG":["key","ngay","ma_nv","ho_ten","ma_ca","doi_ca","gio_vao","gio_ra","phut_lam","phut_muon","phut_ve_som","phut_ot","cong","trang_thai","co","ghi_chu","sua_tay"],"BAO_CAO":["key","ngay","ma_nv","ho_ten","ma_ca","thoi_gian_gui","ly_do_chua_chot","cau_hoi_khach","san_pham_quan_tam","de_xuat","cmt_rep","tin_rep","khach_tu_van","don_chot","doanh_so","task","muc_trong","noi_dung_goc"],"DON_PHEP":["ma_don","ngay_tao","ma_nv","ho_ten","tu_ngay","den_ngay","so_ngay","ly_do","trang_thai","nguoi_duyet","thoi_gian_duyet","ghi_chu_duyet","so_ngay_co_luong","gap","da_nhac"],"BANG_LUONG":["key","ky","ma_nv","ho_ten","cong_chuan","cong","phep_nam","ngay_le","ngay_nghi_tuan","khong_phep","cong_tinh_luong","cong_them","luong_cung","don_gia_gio","luong_theo_cong","gio_ot_thuong","tien_ot_thuong","gio_ot_ngay_nghi","tien_ot_ngay_nghi","gio_ot_le","tien_ot_le","luong_13","quy_13","thuc_linh","xep_loai","diem","trang_thai","nguoi_duyet","thoi_gian_duyet","da_gui_sep","ghi_chu_sep","thoi_gian_chot"],"LOG_ZALO":["thoi_gian","zalo_id","ten_zalo","chat_id","loai_chat","loai_lenh","noi_dung","ket_qua","message_id"]};
const inp = $('Lọc & chuẩn hoá').first().json;
const rows = n => { try { return $(n).all().map(i => i.json); } catch (e) { return []; } };
const d = SEN.prep({ nv: rows('Đọc NHAN_VIEN'), ca: rows('Đọc CA_LAM'), cauhinh: rows('Đọc CAU_HINH'), le: rows('Đọc NGAY_LE'), cc: rows('Đọc CHAM_CONG'), bc: rows('Đọc BAO_CAO'), don: rows('Đọc DON_PHEP'), luong: rows('Đọc BANG_LUONG') });
let acts = [];
try {
  acts = inp.mode === 'msg' ? SEN.handleMessage(d, inp.ev) : SEN.handleTick(d, inp.ms);
} catch (e) {
  if (inp.mode === 'msg') acts = [{ _op: 'send', chat_id: inp.ev.chat_id, text: '⚠️ Sen gặp lỗi khi xử lý, quản lý kiểm tra n8n giúp nhé. (' + e.message + ')' }];
  else throw e;
}
const out = [];
for (const a of acts) {
  if (a._op === 'send') { if (a.chat_id) out.push({ json: { chat_id: a.chat_id, text: a.text } }); continue; }
  const row = {};
  (HEADERS[a._sheet] || []).forEach(h => { if (a[h] !== undefined) row[h] = a[h] == null ? '' : a[h]; });
  out.push({ json: row });
}
return out;
