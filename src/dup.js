const fs=require('fs');const h=fs.readFileSync('index.html','utf8');
const m=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
global.window={};global.document={};
const src=m.filter(s=>/BOOKS/.test(s)&&!/function leaf/.test(s)).join('\n');
const vm=require('vm');const ctx={console,window:{},localStorage:{}};vm.createContext(ctx);
for(const s of m.slice(0,4)){try{vm.runInContext(s,ctx)}catch(e){}}
const B=vm.runInContext('BOOKS',ctx);
for(const l of['hi','mr']){const t={};let n=0;B[l].items.forEach(i=>{n++;t[i.title]=(t[i.title]||0)+1});
console.log(l,n,'dups:',Object.entries(t).filter(e=>e[1]>1).map(e=>e[0]));
const c={};B[l].items.forEach(i=>c[i.cat]=(c[i.cat]||0)+1);console.log(c)}
const norm=s=>s.replace(/[^ऀ-ॿ]/g,'').replace(/[ँं़॑-॔ॐ।॥]/g,'');
const it=B.hi.items;const sim=(a,b)=>{const s=new Set();for(let i=0;i<a.length-4;i++)s.add(a.substr(i,5));let k=0;const t=new Set();for(let i=0;i<b.length-4;i++){const g=b.substr(i,5);if(s.has(g)&&!t.has(g)){k++;t.add(g)}}const u=new Set();for(let i=0;i<b.length-4;i++)u.add(b.substr(i,5));return k/Math.min(s.size,u.size)};
for(let i=0;i<it.length;i++)for(let j=i+1;j<it.length;j++){if(it[i].cat!=it[j].cat)continue;const a=norm(it[i].blocks.map(b=>b.x).join('')),b=norm(it[j].blocks.map(b=>b.x).join(''));const r=sim(a,b);if(r>0.5&&a.length>40&&b.length>40)console.log(r.toFixed(2),it[i].title,'|',it[j].title)}
const x=it.find(i=>i.title=='आरती ज्ञानराजा');console.log(x&&x.blocks.length, x&&norm(x.blocks.map(b=>b.x).join('')).length);
