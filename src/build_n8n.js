const fs = require('fs');
const crypto = require('crypto');
const { HEADERS } = JSON.parse(fs.readFileSync('demo.json'));
const core = fs.readFileSync('core.js', 'utf8').replace(/if \(typeof module[^\n]*\n?/, '');
const uid = () => crypto.randomUUID();
const SET = '⚙️ Cài đặt';
const FILTER = 'Lọc & chuẩn hoá';
const READS = [['NHAN_VIEN', 'nv'], ['CA_LAM', 'ca'], ['CAU_HINH', 'cauhinh'], ['NGAY_LE', 'le'], ['CHAM_CONG', 'cc'], ['BAO_CAO', 'bc'], ['DON_PHEP', 'don'], ['BANG_LUONG', 'luong']];

const filterCode = `// Nhận tin từ Zalo Bot hoặc nhịp lịch
const set = $('${SET}').first().json;
const j = $input.first().json;
// --- Nhịp lịch ---
if (!j.body && !j.headers) return [{ json: { mode: 'tick', ms: Date.now() } }];
// --- Tin Zalo ---
const h = j.headers || {};
const secret = h['x-bot-api-secret-token'] || h['X-Bot-Api-Secret-Token'] || '';
if (set.WEBHOOK_SECRET && secret !== set.WEBHOOK_SECRET) return []; // không phải Zalo gọi
let b = j.body || {};
if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return []; } }
const r = b.result || b;
const ev = r.event_name || '';
const m = r.message || {};
if (ev && !/message\\.text/.test(ev)) return [];          // chỉ xử lý tin chữ
if (!m.text || (m.from && m.from.is_bot)) return [];
let ms = Number(m.date) || Date.now();
if (ms < 1e12) ms *= 1000;
if (Math.abs(ms - Date.now()) > 10 * 60 * 1000) ms = Date.now();
return [{ json: { mode: 'msg', ev: {
  zalo_id: String((m.from || {}).id || ''), ten_zalo: (m.from || {}).display_name || '',
  chat_id: String((m.chat || {}).id || (m.from || {}).id || ''), chat_type: (m.chat || {}).chat_type || '',
  text: m.text, ms, message_id: m.message_id || '' } } }];`;

const senCode = `// ===== BOT SEN – xử lý tin nhắn & lịch tự động =====
// Logic nằm trong SEN (bên dưới). Quy tắc sửa trong tab CAU_HINH, không cần sửa code.
${core}
const HEADERS = ${JSON.stringify(HEADERS)};
const inp = $('${FILTER}').first().json;
const rows = n => { try { return $(n).all().map(i => i.json); } catch (e) { return []; } };
const d = SEN.prep({ ${READS.map(([s, k]) => `${k}: rows('Đọc ${s}')`).join(', ')} });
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
return out;`;

const nodes = [], connections = {};
const link = (a, b, outIdx = 0) => {
  connections[a] = connections[a] || { main: [] };
  while (connections[a].main.length <= outIdx) connections[a].main.push([]);
  connections[a].main[outIdx].push({ node: b, type: 'main', index: 0 });
};
const docId = { __rl: true, value: `={{ $('${SET}').first().json.SHEET_ID }}`, mode: 'id' };
const sheet = name => ({ __rl: true, value: name, mode: 'name' });

nodes.push({ id: uid(), name: 'Zalo Webhook', type: 'n8n-nodes-base.webhook', typeVersion: 2, position: [-1000, 0], webhookId: uid(),
  parameters: { httpMethod: 'POST', path: 'sen-zalo', responseMode: 'onReceived', options: {} } });
nodes.push({ id: uid(), name: 'Lịch mốc cố định', type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: [-1000, 220],
  parameters: { rule: { interval: [{ field: 'cronExpression', expression: '30 6,8,14 * * *' }, { field: 'cronExpression', expression: '0 8 * * *' }, { field: 'cronExpression', expression: '30 22 * * *' }] } } });
nodes.push({ id: uid(), name: SET, type: 'n8n-nodes-base.set', typeVersion: 3.4, position: [-760, 100],
  parameters: { mode: 'manual', includeOtherFields: true, options: {}, assignments: { assignments: [
    { id: uid(), name: 'BOT_TOKEN', value: 'DAN_BOT_TOKEN_CUA_SEN_VAO_DAY', type: 'string' },
    { id: uid(), name: 'WEBHOOK_SECRET', value: 'doi-chuoi-bi-mat-nay-8-ky-tu-tro-len', type: 'string' },
    { id: uid(), name: 'SHEET_ID', value: 'DAN_ID_GOOGLE_SHEET_VAO_DAY', type: 'string' }] } } });
nodes.push({ id: uid(), name: FILTER, type: 'n8n-nodes-base.code', typeVersion: 2, position: [-540, 100], parameters: { jsCode: filterCode } });
link('Zalo Webhook', SET); link('Lịch mốc cố định', SET); link(SET, FILTER);

let prev = FILTER;
READS.forEach(([s], i) => {
  const name = 'Đọc ' + s;
  nodes.push({ id: uid(), name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, position: [-320 + i * 200, 100],
    executeOnce: true, alwaysOutputData: true,
    parameters: { authentication: 'serviceAccount', operation: 'read', documentId: docId, sheetName: sheet(s), options: {} } });
  link(prev, name); prev = name;
});
const SEN = '🌸 Sen xử lý';
nodes.push({ id: uid(), name: SEN, type: 'n8n-nodes-base.code', typeVersion: 2, position: [1300, 100], parameters: { jsCode: senCode } });
link(prev, SEN);

const ROUTE = 'Phân loại';
nodes.push({ id: uid(), name: ROUTE, type: 'n8n-nodes-base.switch', typeVersion: 3.2, position: [1520, 100],
  parameters: { mode: 'expression', numberOutputs: 6,
    output: '={{ $json.loai_lenh !== undefined ? 4 : $json.thoi_gian_gui !== undefined ? 1 : $json.ma_don !== undefined ? 2 : $json.ky !== undefined ? 3 : $json.gio_vao !== undefined ? 0 : 5 }}' } });
link(SEN, ROUTE);
const writes = [['CHAM_CONG', 'key'], ['BAO_CAO', 'key'], ['DON_PHEP', 'ma_don'], ['BANG_LUONG', 'key'], ['LOG_ZALO', null]];
writes.forEach(([s, key], i) => {
  const name = (key ? 'Ghi ' : 'Nhật ký ') + s;
  nodes.push({ id: uid(), name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, position: [1800, -260 + i * 150],
    onError: 'continueRegularOutput',
    parameters: { authentication: 'serviceAccount', operation: key ? 'appendOrUpdate' : 'append', documentId: docId, sheetName: sheet(s),
      columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: key ? [key] : [], schema: [] },
      options: { cellFormat: 'RAW', handlingExtraData: 'ignoreIt' } } });
  link(ROUTE, name, i);
});
const SEND = 'Gửi tin Zalo';
nodes.push({ id: uid(), name: SEND, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [1800, 520], onError: 'continueRegularOutput',
  parameters: { method: 'POST', url: `=https://bot-api.zaloplatforms.com/bot{{ $('${SET}').first().json.BOT_TOKEN }}/sendMessage`,
    sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify({ chat_id: $json.chat_id, text: $json.text }) }}',
    options: { batching: { batch: { batchSize: 1, batchInterval: 500 } } } } });
link(ROUTE, SEND, 5);

// Nhánh đăng ký webhook (bấm chạy tay 1 lần)
nodes.push({ id: uid(), name: '▶ Đăng ký webhook (chạy 1 lần)', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [-1000, 560], parameters: {} });
nodes.push({ id: uid(), name: 'Thông tin webhook', type: 'n8n-nodes-base.set', typeVersion: 3.4, position: [-760, 560],
  parameters: { mode: 'manual', options: {}, assignments: { assignments: [
    { id: uid(), name: 'BOT_TOKEN', value: 'DAN_BOT_TOKEN_CUA_SEN_VAO_DAY', type: 'string' },
    { id: uid(), name: 'WEBHOOK_URL', value: 'https://TEN-MIEN-N8N-CUA-BAN/webhook/sen-zalo', type: 'string' },
    { id: uid(), name: 'WEBHOOK_SECRET', value: 'doi-chuoi-bi-mat-nay-8-ky-tu-tro-len', type: 'string' }] } } });
nodes.push({ id: uid(), name: 'Zalo setWebhook', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [-540, 560],
  parameters: { method: 'POST', url: '=https://bot-api.zaloplatforms.com/bot{{ $json.BOT_TOKEN }}/setWebhook',
    sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify({ url: $json.WEBHOOK_URL, secret_token: $json.WEBHOOK_SECRET }) }}', options: {} } });
link('▶ Đăng ký webhook (chạy 1 lần)', 'Thông tin webhook'); link('Thông tin webhook', 'Zalo setWebhook');

const note = (content, pos, w, h, color) => nodes.push({ id: uid(), name: 'Ghi chú ' + nodes.length, type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: pos,
  parameters: { content, width: w, height: h, color } });
note('## 🌸 Bot Sen – chấm công Team Sale\n1. Mở **⚙️ Cài đặt**: dán BOT_TOKEN, đổi WEBHOOK_SECRET, kiểm tra SHEET_ID.\n2. Chọn credential Google Sheets cho **8 node Đọc** và **5 node Ghi**.\n3. Bật workflow (Active).\n4. Chạy tay nhánh **▶ Đăng ký webhook** 1 lần (dùng Production URL của node Zalo Webhook).\n\nQuy tắc chấm công / OT / giờ nhắc: sửa tab **CAU_HINH** trong Google Sheet.', [-1060, -330], 520, 300, 4);
note('### Đọc toàn bộ dữ liệu\nMỗi tin nhắn và mỗi nhịp lịch, Sen đọc lại các tab để luôn dùng số mới nhất.', [-360, -110], 1640, 180, 7);
note('### Ghi kết quả & trả lời\nPhân loại theo cột: CHAM_CONG · BAO_CAO · DON_PHEP · BANG_LUONG · LOG_ZALO · gửi Zalo', [1480, -420], 560, 140, 6);
note('### Đăng ký webhook với Zalo\nChỉ chạy lại khi đổi token/URL/secret.', [-1060, 470], 700, 260, 3);

const wf = { name: 'Bot Sen – Chấm công Team Sale (Zalo)', nodes, connections, active: false, settings: { executionOrder: 'v1', timezone: 'Asia/Ho_Chi_Minh' }, pinData: {}, meta: { templateCredsSetupCompleted: false } };
fs.writeFileSync('Bot-Sen-n8n-workflow.json', JSON.stringify(wf, null, 2));
// xuất code để test cú pháp
fs.writeFileSync('_filter.js', filterCode); fs.writeFileSync('_sen.js', senCode);
console.log('nodes', nodes.length, 'bytes', fs.statSync('Bot-Sen-n8n-workflow.json').size);
