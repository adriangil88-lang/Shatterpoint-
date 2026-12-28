import * as Geo from './geometry.js';
// Empujar/atraer (§16): el objeto se mueve TODA la longitud de la plantilla (n alcances) en línea recta alejándose/acercándose al origen;
// se detiene al tocar terreno de nivel ≥, otro objeto de nivel ≥ o el borde del campo (último punto permitido).
export function pushChar(g,ch,origin,n,mode,deg=0){const pre={x:ch.x,y:ch.y,z:ch.z};const r=pushChar0(g,ch,origin,n,mode,deg);if(globalThis.__ORPUSH)globalThis.__ORPUSH(g,ch,origin,n,mode,pre,r);return r;}
// 1087-1091 (MOV-EMPUJAR): el objeto puede ser movido «en cualquier dirección que no atraviese ninguno de los brazos de la plantilla»: la plantilla girada 90° deja un semiplano hacia delante (alejándose del origen en un empujón, hacia él en una atracción); el jugador que resuelve el efecto elige la dirección dentro de ±90° de la línea recta (0° = línea recta por los centros).
export const PUSH_DEGS=[0,-15,15,-30,30,-45,45,-60,60,-75,75,-90,90];
const rotDir=(dx,dy,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[dx*c-dy*s,dx*s+dy*c];};
export function pushDirOpts(g,ch,origin,n,mode){if(ch.frozen)return[];let dx=ch.x-origin.x,dy=ch.y-origin.y;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;if(mode==='toward'){dx=-dx;dy=-dy;}
  const out=[],seen=new Set();for(const deg of PUSH_DEGS){const [rx,ry]=rotDir(dx,dy,deg),d=pushDest(g,ch,rx,ry,n),k=Math.round(d.x*10)+','+Math.round(d.y*10);if(seen.has(k)||Math.hypot(d.x-ch.x,d.y-ch.y)<1e-6&&deg!==0)continue;seen.add(k);out.push({deg,dest:{x:Math.round(d.x*10)/10,y:Math.round(d.y*10)/10}});}
  return out;}
function pushChar0(g,ch,origin,n,mode,deg=0){ // mode 'away'|'toward'
  if(ch.frozen)return{x:ch.x,y:ch.y}; // Captured / Off Duty: no pueden ser movidos
  let dx=ch.x-origin.x,dy=ch.y-origin.y;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;if(mode==='toward'){dx=-dx;dy=-dy;}
  if(deg){if(Math.abs(deg)>90+1e-9)throw new Error('dirección de empujón fuera del semiplano');[dx,dy]=rotDir(dx,dy,deg);}
  const last=pushDest(g,ch,dx,dy,n);ch.x=last.x;ch.y=last.y;if((g.terrain||[]).length)ch.z=Geo.groundZ(ch,g.terrain||[],ch);return last;
}
// Destino de un Empujón de Alcance n en la dirección (dx,dy) (vector unitario) SIN mover al personaje: se detiene al tocar terreno de nivel ≥, otro objeto de nivel ≥ o el borde del campo.
export function pushDest(g,ch,dx,dy,n){
  const L=Geo.rangeMM(n);
  const others=Object.values(g.chars).filter(o=>o.id!==ch.id&&!o.defeated);  // una peana de personaje Derrotado ya no está en el campo
  let last={x:ch.x,y:ch.y};const step=1;
  for(let d=step;d<=L+step-1e-9;d+=step){if(d>L)d=L; // última iteración exactamente en la longitud completa de la plantilla
   
    const t={...ch,x:ch.x+dx*d,y:ch.y+dy*d};
    if(!Geo.inField(t))break;
    if(others.some(o=>o.z>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)&&Math.hypot(o.x-t.x,o.y-t.y)<o.r+t.r))break; // 512/1016: contacto con un personaje de igual o mayor nivel termina de inmediato; uno más bajo se sobrevuela (se comprueba al terminar, más abajo)
    let blocked=false;
    for(const te of g.terrain||[]){if(te.top<ch.z-Geo.rangeMM(Geo.CFG.levelDiff)-1e-9)continue;if(te.impassable||te.obstructed||te.top>ch.z+Geo.rangeMM(Geo.CFG.levelDiff)){const inT=Geo.overlapsT(t,te,true);
      const wasIn=Geo.overlapsT(ch,te,true);
      if(inT&&!wasIn&&te.top>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)){blocked=true;break;}}}
    if(blocked)break;
    last={x:t.x,y:t.y};if(d>=L)break;
  }
  // Reglas 514-515, 525-526 y 537 (auditoría 40): si el objeto terminara el Empujón solapando PARCIALMENTE una parte de terreno de su Elevación (colgando del borde de la plataforma, o apoyándose a medias sobre ella), se detiene en la última posición de la plantilla en la que no lo estaba
  const T=g.terrain||[];const hz=(x,y)=>({...ch,x,y,z:ch.z}); // Nivel de altura de salida (1031-1032): hasta el final del movimiento se evalúa el solape parcial a ese nivel (1017-1018, 1037)
  // 1082 (p.28): «o si va a entrar en contacto o solaparse con la peana de otro personaje»: un personaje más bajo se sobrevuela, pero el objeto no puede TERMINAR solapando su peana (1045)
  const lowerHit=(x,y)=>others.some(o=>o.z<ch.z-Geo.rangeMM(Geo.CFG.levelDiff)&&Math.hypot(o.x-x,o.y-y)<o.r+ch.r-1e-9);
  const badEnd=(x,y)=>(T.length&&Geo.hangs(hz(x,y),T))||lowerHit(x,y);
  if(badEnd(last.x,last.y)){const sx=ch.x,sy=ch.y,len=Math.hypot(last.x-sx,last.y-sy);
    let ok={x:sx,y:sy};for(let d=Math.floor(len);d>=1;d-=1){const x=sx+(last.x-sx)*d/len,y=sy+(last.y-sy)*d/len;if(!badEnd(x,y)){ok={x,y};break;}}
    last=ok;}
  return last;
}
