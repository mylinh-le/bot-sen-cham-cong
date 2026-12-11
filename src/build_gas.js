const fs=require('fs');
const {HEADERS}=JSON.parse(fs.readFileSync('demo.json'));
const core=fs.readFileSync('core.js','utf8').replace(/if \(typeof module[^\n]*\n?/,'');
let h=fs.readFileSync('page.tpl.html','utf8');
const rep=(a,b)=>{ if(!h.includes(a)) throw new Error('missing: '+a.slice(0,60)); h=h.replace(a,()=>b); };
rep('/*CORE*/',core);
rep('/*DEMO*/',JSON.stringify({HEADERS,T:{}}));
rep(/<meta name="claude:search"[^>]*>\n/.exec(h)[0],'');
// lớp dữ liệu: google.script.run thay cho connector
rep("const use = n =>","let PIN=(()=>{try{return sessionStorage.getItem('sen.pin')||''}catch(e){return ''}})();\nconst gs = (fn,...a) => new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(e=>{const m=e&&e.message||String(e);no({code:/PIN_/.test(m)?m.match(/PIN_\\w+/)[0]:'gas',message:m})})[fn](PIN,...a));\nconst use = n =>");
rep(/async function loadSheet\(\)\{[\s\S]*?\n\}\nasync function writeRange/.exec(h)[0],
`async function loadSheet(){
  try{
    const vals = await gs('getData');
    const raw = {}; SHEETS.forEach(s=>{ raw[s]=toObjs(vals[s]||[]); });
    if(!raw.NHAN_VIEN.length) throw {message:'Tab NHAN_VIEN trống'};
    build(raw); S.source='sheet'; S.err=''; S.loadedAt=new Date(); return true;
  }catch(e){ if(/^PIN_/.test(e.code)){ askPin(e.code); return false; } S.err='Không đọc được Google Sheet: '+(e.message||e.code); return false; }
}
async function writeRange`);
rep("if(S.source!=='sheet'||!S.mcp) throw {code:'demo'};\n  return S.mcp.callTool('Google Sheets','update_values',{spreadsheetId:S.sheetId, range, values});","if(S.source!=='sheet') throw {code:'demo'};\n  return gs('updateRange', range, values);");
// in bảng lương: mở tab mới rồi in
rep(/async function downloadPay\(\)\{[\s\S]*?\n\}\nasync function copyPay/.exec(h)[0],
`async function downloadPay(){
  const ym=$('mPay').value, html=printableHTML(ym);
  try{ const w=window.open('','_blank'); if(!w) throw 0; w.document.open(); w.document.write(html); w.document.close(); setTimeout(()=>{try{w.focus();w.print()}catch(e){}},400); }
  catch(e){ $('payMsg').innerHTML='<p class="msg">Trình duyệt chặn cửa sổ mới – cho phép pop-up cho trang này rồi bấm lại.</p>'; }
}
async function copyPay`);
rep('>Tải bản in<','>In bảng lương<');
rep('<main>',`<style>#pinBox[hidden]{display:none!important}</style><div id="pinBox" hidden style="position:fixed;inset:0;z-index:50;background:var(--leaf);display:grid;place-items:center;padding:16px"><form id="pinForm" style="background:var(--bg);color:var(--ink);border-radius:16px;padding:24px;width:min(100%,340px)"><h2 style="font-size:24px">Sổ chấm công</h2><p class="note" style="margin:6px 0 14px">Nhập mã PIN để xem.</p><input id="pinIn" type="password" inputmode="numeric" autocomplete="current-password" style="width:100%;min-height:48px;font-size:20px;letter-spacing:.3em;border:1px solid var(--line);border-radius:10px;padding:0 12px;background:var(--bg)" aria-label="Mã PIN"><p id="pinErr" class="note" style="color:var(--sen);min-height:1.4em"></p><button class="btn pri" style="width:100%" type="submit">Mở</button></form></div><main>`);
rep("function route(){","function askPin(code){ $('pinBox').hidden=false; $('pinErr').textContent=code==='PIN_SAI'?'Mã PIN không đúng.':code==='PIN_KHOA'?'Nhập sai quá nhiều lần – thử lại sau 10 phút.':''; setTimeout(()=>$('pinIn').focus(),50); }\nfunction route(){");
rep("$('reload').addEventListener('click',refresh);","$('reload').addEventListener('click',refresh);\n$('pinForm').addEventListener('submit',e=>{e.preventDefault(); PIN=$('pinIn').value.trim(); try{sessionStorage.setItem('sen.pin',PIN)}catch(x){} $('pinBox').hidden=true; refresh();});");
rep("(async()=>{ try{ S.mcp=await use('mcp'); }catch(e){ S.mcp=null; } if(S.mcp) refresh(); else { S.err='Trang đang mở ngoài claude.ai hoặc chưa cấp quyền connector – đang hiển thị dữ liệu mẫu.'; renderTop(); } })();","refresh();");
rep("build(demoRaw()); renderAll(); route();","build(demoRaw()); route();");
rep("const ok=await loadSheet(); if(!ok&&S.source!=='sheet') build(demoRaw()); renderAll();","const ok=await loadSheet(); if(!ok&&S.source!=='sheet'){ $('srcinfo').textContent=S.err; return; } renderAll();");
// tab Cài đặt: bỏ ô ID (trang gắn sẵn với Sheet)
rep(/<h3>Nguồn dữ liệu<\/h3>[\s\S]*?<p class="note" id="sheetLink"><\/p>/.exec(h)[0],
`<h3>Nguồn dữ liệu</h3>
    <p class="note" style="margin-bottom:12px">Trang này chạy bằng Google Apps Script, gắn thẳng với Google Sheet chứa nó. Muốn đổi quy tắc chấm công, OT hay giờ nhắc: sửa tab CAU_HINH trong Sheet rồi bấm "Tải lại".</p>
    <input id="sheetId" type="hidden"><button id="saveSheet" type="button" hidden></button><p class="note" id="sheetLink"></p>`);
rep("$('sheetId').value=S.sheetId; $('sheetLink').innerHTML=`<a href=\"https://docs.google.com/spreadsheets/d/${encodeURIComponent(S.sheetId)}/edit\" target=\"_blank\" rel=\"noopener\">Mở Google Sheet</a>`;","");
rep("$('srcpill').className='pill '+(live?'live':'demo'); $('srcpill').textContent=live?'Google Sheet':'Dữ liệu mẫu';","$('srcpill').className='pill '+(live?'live':'demo'); $('srcpill').textContent=live?'Google Sheet':'Đang tải';");
rep(`<span id="srcpill" class="pill demo">Dữ liệu mẫu</span>`,`<span id="srcpill" class="pill demo">Đang tải</span>`);
fs.mkdirSync('gas',{recursive:true});fs.writeFileSync('gas/Index.html',h);
fs.writeFileSync('gas/Code.gs',`/**
 * SỔ CHẤM CÔNG TEAM SALE – Web App (Google Apps Script)
 * Gắn trong Google Sheet: Tiện ích mở rộng → Apps Script.
 * Triển khai: Deploy → New deployment → Web app → Execute as: Me
 *   - Chỉ bạn dùng:            Who has access: Only myself  (không cần PIN)
 *   - Đưa link cho người khác: Who has access: Anyone       + đặt PIN (hàm datMaPin bên dưới)
 * Google Sheet KHÔNG cần chia sẻ cho ai: trang chạy bằng quyền của chủ Sheet.
 */
const SHEETS = ${JSON.stringify(['NHAN_VIEN','CA_LAM','CAU_HINH','NGAY_LE','CHAM_CONG','BAO_CAO','DON_PHEP','BANG_LUONG'])};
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
  if (!/^(CHAM_CONG|BANG_LUONG)![A-Z]+\\d+:[A-Z]+\\d+$/.test(a1)) throw new Error('Không được ghi vùng ' + a1);
  const range = SpreadsheetApp.getActiveSpreadsheet().getRange(a1);
  range.setNumberFormat('@').setValues(values);
  return true;
}
`);
console.log('Index.html', h.length);
