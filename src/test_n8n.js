const fs=require('fs');const {T}=require('./demo.json');
const run=(code,ctx)=>new Function('$','$input',code)(ctx.$,ctx.$input);
const asSheet=rows=>rows.map((r,i)=>({json:Object.assign({row_number:i+2},Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v==null?'':String(v)])))}));
const nodes={'⚙️ Cài đặt':[{json:{BOT_TOKEN:'x',WEBHOOK_SECRET:'sec12345',SHEET_ID:'y'}}]};
['NHAN_VIEN','CA_LAM','CAU_HINH','NGAY_LE','CHAM_CONG','BAO_CAO','DON_PHEP','BANG_LUONG'].forEach(s=>nodes['Đọc '+s]=T[s].length?asSheet(T[s]):[{json:{}}]);
const filter=fs.readFileSync('_filter.js','utf8'), sen=fs.readFileSync('_sen.js','utf8');
function go(input){
  const f=run(filter,{$:n=>({first:()=>nodes[n][0],all:()=>nodes[n]}),$input:{first:()=>({json:input})}});
  if(!f.length) return console.log('filtered out');
  nodes['Lọc & chuẩn hoá']=f;
  const out=run(sen,{$:n=>({first:()=>nodes[n][0],all:()=>nodes[n]})});
  out.forEach(o=>{const j=o.json;const r=j.loai_lenh!==undefined?'LOG':j.thoi_gian_gui!==undefined?'BAO_CAO':j.ma_don!==undefined?'DON':j.ky!==undefined?'LUONG':j.gio_vao!==undefined?'CC':'SEND';console.log(r, r==='SEND'?j.text.slice(0,200):JSON.stringify(j).slice(0,160))});
}
const body=(text,from='7100000000000000104',chat='9000000000000000001',type='GROUP')=>({headers:{'x-bot-api-secret-token':'sec12345'},body:{ok:true,result:{event_name:'message.text.received',message:{from:{id:from,display_name:'Tú',is_bot:false},chat:{id:chat,chat_type:type},text,message_id:'1',date:Date.now()}}}});
console.log('== kết ca Tú');go(body('@Sen Tú - 14-22 - kết ca'));
console.log('== sai secret');go({headers:{},body:{result:{message:{text:'hi'}}}});
console.log('== sếp hôm nay');go(body('@Sen hôm nay','7100000000000000301'));
console.log('== sếp Lan tháng này trong nhóm');go(body('@Sen Lan tháng này','7100000000000000301'));
console.log('== người lạ');go(body('@Sen An - 6-14 - bắt đầu','999'));
console.log('== tick');go({});
