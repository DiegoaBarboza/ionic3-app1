// Ícones (lucide) usados no site e nos impressos, como JSON { nome: "<path…>" }.
const fs=require('fs');
const names=['camera','wifi-off','bell-ring','history','paperclip','download','chart-column','gauge','sparkles','smartphone','check','arrow-right','shield-check','users','file-text','timer','route','receipt','badge-check','wrench','plus','menu','x','calendar-range','package','truck','clipboard-check','message-circle','circle-x','lock'];
const out={};
for(const n of names){
 const p='node_modules/lucide-react/dist/esm/icons/'+n+'.js';
 if(!fs.existsSync(p)){console.error('missing',n);continue}
 const s=fs.readFileSync(p,'utf8');
 const m=s.match(/createLucideIcon\(\s*"[^"]+",\s*(\[[\s\S]*\])\s*\);/);
 if(!m){console.error('nomatch',n);continue}
 const arr=eval(m[1]);
 out[n]=arr.map(([t,a])=>'<'+t+' '+Object.entries(a).filter(([k])=>k!=='key').map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
}
process.stdout.write(JSON.stringify(out));

