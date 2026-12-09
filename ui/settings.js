// Ajustes persistentes (localStorage) y su aplicación a la interfaz.
const KEY='sp_settings';
export const DEF={sound:true,haptics:true,music:false,scale:1,contrast:false,cb:false,battery:false,mini:'auto',map:'default',notices:'each',popups:'full',confirmActs:false,fastFx:false,confirmAttack:true,aiExplain:true,diff:'normal',notify:false,aiSpeed:'1',aiCam:true,gfx:'auto'};
export const S={...DEF};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
const subs=[];export const onSettings=f=>subs.push(f);
export function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}apply();}
export function apply(){const r=document.documentElement;r.style.setProperty('--sc',S.scale);document.body.style.fontSize=(14*S.scale)+'px';
  r.classList.toggle('hc',!!S.contrast);r.classList.toggle('cb',!!S.cb);subs.forEach(f=>f(S));}
