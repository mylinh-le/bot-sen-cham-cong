/**
 * SỔ CHẤM CÔNG TEAM SALE – Web App (Google Apps Script)
 * Gắn trong Google Sheet: Tiện ích mở rộng → Apps Script.
 * Triển khai: Deploy → New deployment → Web app → Execute as: Me
 *   - Chỉ bạn dùng:            Who has access: Only myself  (không cần PIN)
 *   - Đưa link cho người khác: Who has access: Anyone       + đặt PIN (hàm datMaPin bên dưới)
 * Google Sheet KHÔNG cần chia sẻ cho ai: trang chạy bằng quyền của chủ Sheet.
 */
const SHEETS = ["NHAN_VIEN","CA_LAM","CAU_HINH","NGAY_LE","CHAM_CONG","BAO_CAO","DON_PHEP","BANG_LUONG"];
const COLS = { NHAN_VIEN: 11, CA_LAM: 8, CAU_HINH: 3, NGAY_LE: 3, CHAM_CONG: 17, BAO_CAO: 17, DON_PHEP: 15, BANG_LUONG: 32 };

// 1) Sửa mã PIN ở dòng dưới, 2) chọn hàm datMaPin trên thanh công cụ và bấm Chạy. Xoá PIN: chạy xoaMaPin.
function datMaPin() { PropertiesService.getScriptProperties().setProperty('APP_PIN', '246810'); }
function xoaMaPin() { PropertiesService.getScriptProperties().deleteProperty('APP_PIN'); }

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Sổ chấm công Team Sale')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function checkPin_(pin) {
  const want = PropertiesService.getScriptProperties().getProperty('APP_PIN');
  if (!want) return;                                   // chưa đặt PIN = không khoá
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pin_fails') || 0);
  if (fails >= 10) throw new Error('PIN_KHOA');        // sai 10 lần → khoá 10 phút
  if (String(pin || '') !== want) {
    cache.put('pin_fails', String(fails + 1), 600);
    Utilities.sleep(700);
    throw new Error(pin ? 'PIN_SAI' : 'PIN_CAN');
  }
}

function getData(pin) {
  checkPin_(pin);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const out = {};
  SHEETS.forEach(name => {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 1) { out[name] = []; return; }
    out[name] = sh.getRange(1, 1, sh.getLastRow(), COLS[name]).getDisplayValues();
  });
  return out;
}

// Chỉ cho ghi 2 vùng: sửa ca (CHAM_CONG) và chốt lương (BANG_LUONG)
function updateRange(pin, a1, values) {
  checkPin_(pin);
  if (!/^(CHAM_CONG|BANG_LUONG)![A-Z]+\d+:[A-Z]+\d+$/.test(a1)) throw new Error('Không được ghi vùng ' + a1);
  const range = SpreadsheetApp.getActiveSpreadsheet().getRange(a1);
  range.setNumberFormat('@').setValues(values);
  return true;
}
