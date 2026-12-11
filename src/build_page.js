const fs=require('fs');
const {HEADERS,T}=JSON.parse(fs.readFileSync('demo.json'));
const t={}; Object.keys(T).forEach(k=>{ if(k==='LOG_ZALO') return; t[k]=T[k].map(r=>{const o=Object.assign({},r); delete o.noi_dung_goc; return o;}); });
const core=fs.readFileSync('core.js','utf8').replace(/if \(typeof module[^\n]*\n?/,'');
let html=fs.readFileSync('page.tpl.html','utf8');
html=html.replace('/*CORE*/',()=>core).replace('/*DEMO*/',()=>JSON.stringify({HEADERS,T:t}).replace(/</g,'\\u003c'));
fs.writeFileSync('index.html',html); console.log('bytes',html.length);
