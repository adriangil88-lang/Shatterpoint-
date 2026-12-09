// Visor de documentos PDF del proyecto (reglas, FAQ, hojas de ayuda, playbooks, cartas…): desplegable, buscador de palabras y navegación por páginas.
// Usa pdf.js (lib/pdfjs). Los PDF están en docs/ y se listan en docs/index.json.
let pdfjs=null,INDEX=null,cur=null,curDoc=null,page=1,zoom=1,term='',hits=[],hitI=-1,allMode=false;
const TXT=new Map(); // file → [{items,str}] por página (texto normalizado en minúsculas sin acentos)
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
async function lib(){if(!pdfjs){pdfjs=await import('./lib/pdfjs/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('./lib/pdfjs/pdf.worker.min.mjs',import.meta.url).href;}return pdfjs;}
const docs=new Map();
async function load(file){if(docs.has(file))return docs.get(file);const L=await lib();const d=await L.getDocument({url:'docs/'+file}).promise;docs.set(file,d);return d;}
async function pageText(file,n){let a=TXT.get(file);if(!a){a=[];TXT.set(file,a);}if(a[n])return a[n];const d=await load(file),p=await d.getPage(n),c=await p.getTextContent();
  const items=c.items.filter(i=>i.str!==undefined).map(i=>({s:i.str,n:norm(i.str),t:i.transform,w:i.width,h:i.height}));a[n]={items,all:norm(items.map(i=>i.s).join(' '))};return a[n];}
const tokens=q=>norm(q).split(/\s+/).filter(x=>x.length>0);
async function searchDoc(file,q,onProg){const tk=tokens(q);if(!tk.length)return[];const d=await load(file),out=[];
  for(let n=1;n<=d.numPages;n++){const pt=await pageText(file,n);if(tk.every(t=>pt.all.includes(t))){let c=0;for(const t of tk){let i=-1;while((i=pt.all.indexOf(t,i+1))>=0)c++;}out.push({file,page:n,count:c});}onProg&&onProg(n,d.numPages);}
  return out;}
function el(tag,attrs={},...kids){const e=document.createElement(tag);for(const k in attrs){if(k==='style')e.style.cssText=attrs[k];else if(k.startsWith('on'))e[k]=attrs[k];else e.setAttribute(k,attrs[k]);}for(const c of kids)e.append(c);return e;}
export async function openDocs(startFile,startPage,startTerm){
  if(!INDEX){try{INDEX=await (await fetch('docs/index.json')).json();}catch(e){INDEX=[];}}
  let ov=document.getElementById('docs');if(ov)ov.remove();
  const css='background:#0b1020;color:#e8ecf5;border:1px solid #33405f;border-radius:8px;padding:6px 10px;font-size:14px;min-height:36px';
  const sel=el('select',{style:css+';max-width:60vw'},...INDEX.map(d=>el('option',{value:d.file},`${d.title} (${d.pages} p.)`)));
  const q=el('input',{type:'search',placeholder:'Buscar palabra o frase…',style:css+';flex:1;min-width:120px'});
  const all=el('input',{type:'checkbox'});const allLbl=el('label',{style:'font-size:12px;display:flex;gap:4px;align-items:center'},all,'En todos los documentos');
  const bP=el('button',{style:css},'◀'),bN=el('button',{style:css},'▶'),cnt=el('span',{style:'font-size:12px;min-width:70px;text-align:center'},'');
  const pPrev=el('button',{style:css},'‹'),pNext=el('button',{style:css},'›'),pInfo=el('input',{type:'number',min:1,value:1,style:css+';width:64px;text-align:center'});const pTot=el('span',{style:'font-size:12px'},'/ 1');
  const zO=el('button',{style:css},'−'),zI=el('button',{style:css},'+'),cl=el('button',{style:css+';background:#7a1f2b'},'✕');
  const list=el('div',{style:'display:none;max-height:28vh;overflow:auto;background:#0f1522;border:1px solid #33405f;border-radius:8px;font-size:13px'});
  const wrap=el('div',{style:'flex:1;overflow:auto;background:#222;text-align:center;-webkit-overflow-scrolling:touch'});const holder=el('div',{style:'position:relative;display:inline-block;margin:6px 0'});const cv=el('canvas');const hl=el('div',{style:'position:absolute;left:0;top:0;pointer-events:none'});holder.append(cv,hl);wrap.append(holder);
  const bar1=el('div',{style:'display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px'},sel,cl);
  const bar2=el('div',{style:'display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:0 6px 6px'},q,bP,cnt,bN,allLbl);
  const bar3=el('div',{style:'display:flex;gap:6px;align-items:center;justify-content:center;padding:0 6px 6px'},pPrev,pInfo,pTot,pNext,zO,zI);
  ov=el('div',{id:'docs',style:'position:fixed;inset:0;z-index:9999;background:#0b1020;display:flex;flex-direction:column'},bar1,bar2,list,bar3,wrap);document.body.append(ov);
  let rendering=0;
  async function render(){const id=++rendering;if(!curDoc)return;page=Math.max(1,Math.min(curDoc.numPages,page));pInfo.value=page;pTot.textContent='/ '+curDoc.numPages;
    const p=await curDoc.getPage(page);if(id!==rendering)return;const base=Math.min((wrap.clientWidth-8)/p.getViewport({scale:1}).width,2.2),sc=base*zoom,dpr=Math.min(window.devicePixelRatio||1,2.5);
    const vp=p.getViewport({scale:sc});let dp=dpr;while(vp.width*dp*vp.height*dp>1.3e7&&dp>0.5)dp*=0.85;cv.width=Math.floor(vp.width*dp);cv.height=Math.floor(vp.height*dp);cv.style.width=vp.width+'px';cv.style.height=vp.height+'px';hl.style.width=vp.width+'px';hl.style.height=vp.height+'px';
    const ctx=cv.getContext('2d');ctx.setTransform(dp,0,0,dp,0,0);await p.render({canvasContext:ctx,viewport:vp}).promise;if(id!==rendering)return;
    hl.innerHTML='';const tk=tokens(term);if(tk.length){const pt=await pageText(cur,page);for(const it of pt.items){for(const t of tk){let i=-1;while((i=it.n.indexOf(t,i+1))>=0){const tx=pdfjs.Util.transform(vp.transform,it.t),h=Math.hypot(tx[2],tx[3]),L=it.s.length||1,x=tx[4]+it.w*sc*i/L,w=it.w*sc*t.length/L;
      hl.append(el('div',{style:`position:absolute;left:${x}px;top:${tx[5]-h}px;width:${w}px;height:${h*1.15}px;background:rgba(255,214,0,.45);border-radius:2px`}));}}}}}
  async function show(file,pg){cur=file;sel.value=file;curDoc=await load(file);page=pg||1;await render();}
  function cntTxt(){cnt.textContent=hits.length?`${hitI+1}/${hits.length}`:(term?'0':'');}
  async function go(i){if(!hits.length)return;hitI=(i+hits.length)%hits.length;const h=hits[hitI];if(h.file!==cur)await show(h.file,h.page);else{page=h.page;await render();}cntTxt();}
  async function doSearch(){term=q.value.trim();hits=[];hitI=-1;list.style.display='none';list.innerHTML='';if(!term){cntTxt();await render();return;}
    cnt.textContent='…';const files=all.checked?INDEX.map(d=>d.file):[cur];
    for(const f of files){const r=await searchDoc(f,term,(n,N)=>{cnt.textContent=`${INDEX.findIndex(d=>d.file===f)+1}/${INDEX.length} · ${n}/${N}`;});hits.push(...r);}
    if(all.checked&&hits.length){const byDoc=hits.reduce((m,h)=>{(m[h.file]=m[h.file]||[]).push(h);return m;},{});list.style.display='block';
      for(const f in byDoc){const d=INDEX.find(x=>x.file===f);const row=el('div',{style:'padding:6px 10px;border-bottom:1px solid #222a40;cursor:pointer'},`${d.title}: pág. ${byDoc[f].map(h=>h.page).join(', ')}`);row.onclick=()=>{hitI=hits.indexOf(byDoc[f][0]);go(hitI);};list.append(row);}}
    cntTxt();if(hits.length)await go(0);else await render();}
  sel.onchange=async()=>{await show(sel.value,1);if(term)doSearch();};
  q.onkeydown=e=>{if(e.key==='Enter')doSearch();};q.onsearch=()=>{if(!q.value){term='';hits=[];cntTxt();render();}};
  bN.onclick=()=>go(hitI+1);bP.onclick=()=>go(hitI-1);all.onchange=()=>{if(term)doSearch();};
  pPrev.onclick=()=>{page--;render();};pNext.onclick=()=>{page++;render();};pInfo.onchange=()=>{page=+pInfo.value||1;render();};
  zI.onclick=()=>{zoom=Math.min(4,zoom*1.25);render();};zO.onclick=()=>{zoom=Math.max(.5,zoom/1.25);render();};cl.onclick=()=>{ov.remove();};
  addEventListener('keydown',function k(e){if(!document.getElementById('docs')){removeEventListener('keydown',k);return;}if(e.key==='Escape')ov.remove();});
  const f0=startFile&&INDEX.find(d=>d.file===startFile)?startFile:(INDEX[0]&&INDEX[0].file);if(!f0){wrap.textContent='No hay documentos.';return;}
  await show(f0,startPage||1);if(startTerm){q.value=startTerm;await doSearch();}
}
