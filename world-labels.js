// Ледь помітні підписи всіх країн світу на основній карті.
const NS='http://www.w3.org/2000/svg';
const svg=document.getElementById('map'),land=document.getElementById('land');
if(svg&&land){
 let names=null,rings=new Map(),raf=0;
 const el=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;return e;};
 const ring=(p,i)=>{if(rings.has(i))return rings.get(i);let best=null;
  for(const part of (p.getAttribute('d')||'').split('Z')){const pts=[...part.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);if(pts.length<3)continue;
   let a=0,cx=0,cy=0;for(let k=0;k<pts.length;k++){const[x1,y1]=pts[k],[x2,y2]=pts[(k+1)%pts.length],f=x1*y2-x2*y1;a+=f;cx+=(x1+x2)*f;cy+=(y1+y2)*f;}
   a/=2;if(!a)continue;const r={area:Math.abs(a),x:cx/(6*a),y:cy/(6*a)};if(!best||r.area>best.area)best=r;}
  rings.set(i,best);return best;};
 function draw(){
  raf=0;if(!names)return;const paths=[...land.querySelectorAll('path')];if(paths.length!==names.length)return;
  let g=svg.querySelector('#world-labels');if(!g){g=el('g',{id:'world-labels','pointer-events':'none'});land.after(g);}
  g.replaceChildren();
  const vb=(svg.getAttribute('viewBox')||'0 0 1080 720').split(/\s+/).map(Number),rect=svg.getBoundingClientRect(),scale=vb[2]/Math.max(280,rect.width||900),fs=11*scale;
  const taken=[...svg.querySelectorAll('#country-labels text')].map(t=>t.textContent.trim().toLocaleLowerCase('uk')),placed=[];
  for(const t of svg.querySelectorAll('#country-labels text')){try{const b=t.getBBox();if(b.width)placed.push({x:b.x,y:b.y,w:b.width,h:b.height});}catch{}}
  const items=paths.map((p,i)=>({n:names[i],r:ring(p,i)})).filter(i=>i.n&&i.r&&i.r.area>1100&&!taken.some(t=>t.includes(i.n.toLocaleLowerCase('uk')))).sort((a,b)=>b.r.area-a.r.area);
  for(const i of items){const{x,y}=i.r;if(x<vb[0]||x>vb[0]+vb[2]||y<vb[1]||y>vb[1]+vb[3])continue;
   const w=i.n.length*fs*.58,h=fs,rc={x:x-w/2,y:y-h/2,w,h};if(placed.some(t=>rc.x<t.x+t.w&&rc.x+rc.w>t.x&&rc.y<t.y+t.h&&rc.y+rc.h>t.y))continue;placed.push(rc);
   g.append(el('text',{x,y:y+fs*.35,'text-anchor':'middle','font-size':fs,'font-weight':600,'letter-spacing':fs*.06,fill:i.n.includes('агресор')?'#b42318':'#a3acb8','fill-opacity':i.n.includes('агресор')?.95:.7,stroke:'#fff','stroke-opacity':.6,'stroke-width':2.5*scale,'paint-order':'stroke','stroke-linejoin':'round'},i.n));}
 }
 const later=()=>{if(!raf)raf=requestAnimationFrame(draw);};
 new MutationObserver(later).observe(svg,{attributes:true,attributeFilter:['viewBox']});
 new MutationObserver(later).observe(land,{childList:true});
 const cl=document.getElementById('country-labels');if(cl)new MutationObserver(later).observe(cl,{childList:true});
 fetch('world-atlas.json').then(r=>r.json()).then(w=>{names=w.features.map(f=>f.properties.uk==='Росія'?'Росія — країна-агресор':f.properties.uk||'');later();}).catch(()=>{});
}
