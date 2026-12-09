// Шар «Запропоновані напрямки» для режиму «FlixBus + KLR · Стратегія».
// Окремий модуль: малює власну групу <g id="fkp"> у #fk-map і додає кнопку, фільтри та позначку в легенду.
const NS='http://www.w3.org/2000/svg',COLOR='#c2185b';
const P=(lon,lat)=>[lon*60,-lat*80];   // та сама проєкція, що й у #fk-map
const UA={name:'Україна',lon:24.02324,lat:49.83826};
const HUBS={
 cgn:{name:'Кельн CGN / Дюссельдорф',lon:7.14,lat:50.87},
 ham:{name:'Гамбург',lon:9.99,lat:53.55},
 ber:{name:'Берлін',lon:13.40,lat:52.52},
 war:{name:'Варшава',lon:21.01,lat:52.23}
};
// [країна, місто, lat, lon, хаб, пріоритет]
const C=[
 ['Нідерланди','Утрехт',52.09,5.12,'cgn',1],['Нідерланди','Ейндговен',51.44,5.48,'cgn',1],['Нідерланди','Тілбург',51.56,5.09,'cgn',2],['Нідерланди','Арнем',51.98,5.91,'cgn',2],['Нідерланди','Гронінген',53.22,6.57,'cgn',3],['Нідерланди','Алмере',52.37,5.22,'cgn',3],
 ['Бельгія','Гент',51.05,3.72,'cgn',1],['Бельгія','Льєж',50.63,5.57,'cgn',1],['Бельгія','Брюссель',50.85,4.35,'cgn',1],['Бельгія','Брюгге',51.21,3.22,'cgn',2],['Бельгія','Шарлеруа',50.41,4.44,'cgn',3],['Бельгія','Мехелен',51.03,4.48,'cgn',3],
 ['Данія','Орхус',56.16,10.20,'ham',2],['Данія','Ольборг',57.05,9.92,'ham',2],['Данія','Вайле',55.71,9.54,'ham',2],['Данія','Есб’єрг',55.48,8.45,'ham',3],['Данія','Роскілле',55.64,12.08,'ham',3],['Данія','Горсенс',55.86,9.85,'ham',3],['Данія','Рандерс',56.46,10.04,'ham',3],['Данія','Сількеборг',56.17,9.55,'ham',3],['Данія','Біллунн',55.73,9.12,'ham',3],
 ['Швеція','Гетеборг',57.71,11.97,'ber',2],['Швеція','Мальме',55.60,13.00,'ber',2],['Швеція','Лунд',55.70,13.19,'ber',3],['Швеція','Євле',60.67,17.14,'ber',3],['Швеція','Уппсала',59.86,17.64,'ber',3],
 ['Норвегія','Осло',59.91,10.75,'ber',2],['Норвегія','Берген',60.39,5.32,'ber',3],['Норвегія','Ставангер',58.97,5.73,'ber',3],['Норвегія','Тронгейм',63.43,10.40,'ber',3],['Норвегія','Крістіансанн',58.15,8.00,'ber',3],
 ['Фінляндія','Гельсінкі',60.17,24.94,'war',2],['Фінляндія','Турку',60.45,22.27,'war',3],['Фінляндія','Тампере',61.50,23.76,'war',3],['Фінляндія','Оулу',65.01,25.47,'war',3],
 ['Литва','Каунас',54.90,23.90,'war',2],['Литва','Клайпеда',55.71,21.14,'war',3],['Литва','Шяуляй',55.93,23.31,'war',3],
 ['Латвія','Єлгава',56.65,23.72,'war',3],['Латвія','Даугавпілс',55.87,26.54,'war',3],
 ['Естонія','Тарту',58.38,26.72,'war',3],['Естонія','Пярну',58.38,24.50,'war',3]
].map(([country,name,lat,lon,hub,p])=>({country,name,lat,lon,hub,p}));
const STYLE={1:{w:2.4,dash:'',op:.95},2:{w:2.4,dash:'',op:.95},3:{w:2.4,dash:'',op:.95}};
const key=c=>c.country+'|'+c.name;
const fil={pr:new Set([1,2,3]),co:new Set(C.map(c=>c.country)),off:new Set()};
const vis=()=>C.filter(c=>fil.pr.has(c.p)&&fil.co.has(c.country)&&!fil.off.has(key(c)));
let on=false,ctx=null;
const $=s=>document.querySelector(s),el=(n,a={},t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;return e};


const UKN={"Russia": "Росія", "Norway": "Норвегія", "France": "Франція", "Tunisia": "Туніс", "Algeria": "Алжир", "Sweden": "Швеція", "Belarus": "Білорусь", "Ukraine": "Україна", "Poland": "Польща", "Austria": "Австрія", "Hungary": "Угорщина", "Moldova": "Молдова", "Romania": "Румунія", "Lithuania": "Литва", "Latvia": "Латвія", "Estonia": "Естонія", "Germany": "Німеччина", "Bulgaria": "Болгарія", "Greece": "Греція", "Turkey": "Туреччина", "Albania": "Албанія", "Croatia": "Хорватія", "Switzerland": "Швейцарія", "Luxembourg": "Люксембург", "Belgium": "Бельгія", "Netherlands": "Нідерланди", "Portugal": "Португалія", "Spain": "Іспанія", "Ireland": "Ірландія", "Italy": "Італія", "Denmark": "Данія", "United Kingdom": "Велика Британія", "Iceland": "Ісландія", "Slovenia": "Словенія", "Finland": "Фінляндія", "Slovakia": "Словаччина", "Czechia": "Чехія", "Morocco": "Марокко", "Bosnia and Herzegovina": "Боснія і Герцеговина", "North Macedonia": "Північна Македонія", "Republic of Serbia": "Сербія", "Montenegro": "Чорногорія", "Kosovo": "Косово"};
const ringCache=new Map();
function bigRing(path){const n=path.dataset.country;if(ringCache.has(n))return ringCache.get(n);let best=null;
 for(const part of (path.getAttribute('d')||'').split('Z')){const pts=[...part.matchAll(/(-?[\d.]+(?:e-?\d+)?),(-?[\d.]+(?:e-?\d+)?)/g)].map(m=>[+m[1],+m[2]]);if(pts.length<3)continue;
  let a=0,cx=0,cy=0;for(let i=0;i<pts.length;i++){const[x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length],f=x1*y2-x2*y1;a+=f;cx+=(x1+x2)*f;cy+=(y1+y2)*f;}
  a/=2;if(!a)continue;const r={area:Math.abs(a),x:cx/(6*a),y:cy/(6*a)};if(!best||r.area>best.area)best=r;}
 ringCache.set(n,best);return best;}
function drawWorldLabels(s,vb,scale){
 let gw=s.querySelector('#fkp-world');if(!gw){gw=el('g',{id:'fkp-world','pointer-events':'none'});const ref=s.querySelector('#fk-lines')||s.querySelector('#fk-country-labels');s.insertBefore(gw,ref||null);}
 gw.replaceChildren();
 const taken=new Set([...s.querySelectorAll('#fk-country-labels text')].map(t=>t.textContent.trim().toLocaleLowerCase('uk')));
 const items=[...s.querySelectorAll('#fk-land [data-country]')].map(p=>({n:p.dataset.uk||UKN[p.dataset.country],r:bigRing(p)})).filter(i=>i.n&&i.r&&i.r.area>12000&&![...taken].some(t=>t.includes(i.n.toLocaleLowerCase('uk')))).sort((a,b)=>b.r.area-a.r.area);
 const fs=11.5*scale,placed=[];
 for(const t of s.querySelectorAll('#fk-country-labels text,#fk-labels text')){try{const b=t.getBBox();if(b.width)placed.push({x:b.x,y:b.y,w:b.width,h:b.height});}catch{}}
 for(const i of items){const{x,y}=i.r;if(x<vb[0]||x>vb[0]+vb[2]||y<vb[1]||y>vb[1]+vb[3])continue;
  const w=i.n.length*fs*.58,h=fs,rc={x:x-w/2,y:y-h/2,w,h};if(placed.some(t=>rc.x<t.x+t.w&&rc.x+rc.w>t.x&&rc.y<t.y+t.h&&rc.y+rc.h>t.y))continue;placed.push(rc);
  gw.append(el('text',{x,y:y+fs*.35,'text-anchor':'middle','font-size':fs,'font-weight':600,'letter-spacing':fs*.06,fill:'#a3acb8','fill-opacity':.7,stroke:'#fff','stroke-opacity':.6,'stroke-width':2.5*scale,'paint-order':'stroke','stroke-linejoin':'round'},i.n));}
}

export function drawProposals(){
 const s=$('#fk-map');if(!s)return;
 let g=s.querySelector('#fkp');if(!g){g=el('g',{id:'fkp'});s.insertBefore(g,s.querySelector('#fk-points')||null);}
 const vb=(s.getAttribute('viewBox')||'0 0 1000 700').split(/\s+/).map(Number),rect=s.getBoundingClientRect(),scale=vb[2]/Math.max(280,rect.width||900);
 drawWorldLabels(s,vb,scale);
 g.replaceChildren();
 let st=document.getElementById('fkp-land-style');if(!st){st=document.createElement('style');st.id='fkp-land-style';document.head.append(st);}
 if(!on){st.textContent='';return;}
 {const EN={'Нідерланди':'Netherlands','Бельгія':'Belgium','Данія':'Denmark','Швеція':'Sweden','Норвегія':'Norway','Фінляндія':'Finland','Литва':'Lithuania','Латвія':'Latvia','Естонія':'Estonia'};
  const cs=[...new Set(vis().map(c=>EN[c.country]).filter(Boolean))];
  st.textContent='#fk-land path.fk-land-focus:not([data-country="Ukraine"]){fill:#fbfcfd;stroke:#cbd5df;stroke-width:.7}'+cs.map(n=>'#fk-land path[data-country="'+n+'"]{fill:#d5cdeb;stroke:#a49abc;stroke-width:1.2}').join('');}

 const V=vis(),used=new Set(V.map(c=>c.hub)),[ux,uy]=P(UA.lon,UA.lat),lines=el('g'),dots=el('g'),labels=el('g');
 const placed=[],fs=13*scale,tip=c=>'Україна → '+c.name+' ('+c.country+')';
 const place=(x,y,text,bold)=>{const w=text.length*fs*.56+6*scale,h=fs*1.15;
  for(const [dx,dy] of [[8,4],[-8-w/scale,4],[8,-8],[-8-w/scale,-8],[-w/scale/2,18]]){const r={x:x+dx*scale,y:y+dy*scale-h,w,h};
   if(!placed.some(t=>r.x<t.x+t.w&&r.x+r.w>t.x&&r.y<t.y+t.h&&r.y+r.h>t.y)){placed.push(r);
    labels.append(el('text',{x:r.x,y:r.y+h-2*scale,'font-size':fs*(bold?1.12:1),'font-weight':bold?700:500,fill:bold?'#7a0f3a':'#3b0a21',stroke:'#fff','stroke-width':3*scale,'paint-order':'stroke','stroke-linejoin':'round'},text));return true;}}
  return false;};
 for(const c of V){const [x,y]=P(c.lon,c.lat),st=STYLE[c.p];
  const ln=el('line',{x1:ux,y1:uy,x2:x,y2:y,stroke:COLOR,'stroke-width':st.w,'stroke-dasharray':st.dash,'stroke-opacity':st.op,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'});
  ln.append(el('title',{},tip(c)));lines.append(ln);}
 for(const c of [...V].sort((a,b)=>a.p-b.p)){const [x,y]=P(c.lon,c.lat);
  const d=el('circle',{cx:x,cy:y,r:4.6*scale,fill:COLOR,stroke:COLOR,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
  d.append(el('title',{},tip(c)));dots.append(d);}
 if(V.length)place(ux,uy,'Україна',true);
 for(const c of [...V].sort((a,b)=>a.p-b.p)){const [x,y]=P(c.lon,c.lat);if(scale<1.6||V.length<=24)place(x,y,c.name,true);}
 g.append(lines,dots,labels);
}
function fitVisible(){
 if(!ctx)return;const V=vis();if(!V.length)return;
 const pts=[[UA.lon,UA.lat],...V.map(c=>[c.lon,c.lat])].map(([lo,la])=>P(lo,la));
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),pad=45,minX=Math.min(...xs)-pad,maxX=Math.max(...xs)+pad,minY=Math.min(...ys)-pad,maxY=Math.max(...ys)+pad;
 const r=$('#fk-map').getBoundingClientRect(),ratio=(r.width||900)/(r.height||650);let w=maxX-minX,h=maxY-minY;
 if(w/h>ratio)h=w/ratio;else w=h*ratio;const cx=(minX+maxX)/2,cy=(minY+maxY)/2;ctx.setBox([cx-w/2,cy-h/2,w,h]);
}
let syncUI=function(){
 const btn=$('#fkp-btn');if(btn)btn.setAttribute('aria-pressed',String(on));
 const pn=$('#fkp-panel');if(!pn)return;
 pn.querySelector('#fkp-body').hidden=!on;
 pn.querySelectorAll('[data-fkp^="m:"]').forEach(i=>{const k=i.dataset.fkp.slice(2),c=C.find(x=>key(x)===k);i.checked=!fil.off.has(k);i.disabled=!(fil.pr.has(c.p)&&fil.co.has(c.country));i.parentElement.style.opacity=i.disabled?.45:1;});
 pn.querySelectorAll('[data-fkp^="p"]').forEach(i=>i.checked=fil.pr.has(+i.dataset.fkp.slice(1)));
 pn.querySelectorAll('[data-fkp^="c:"]').forEach(i=>i.checked=fil.co.has(i.dataset.fkp.slice(2)));
 const n=vis().length;pn.querySelector('#fkp-count').textContent=on?n+' з '+C.length:C.length+' міст';
 const lg=$('#fkp-key');if(lg)lg.hidden=!on;
};
function set(v,fit=true){on=v;syncUI();drawProposals();if(v){if(fit)fitVisible();}else if(fit)ctx?.fit();}
export function mountProposals(c){
 ctx=c;
 if(!$('#fkp-style')){const st=document.createElement('style');st.id='fkp-style';st.textContent='#fkp-panel{border-top:1px solid #e2e8f0;margin-top:14px;padding-top:12px}#fkp-panel h3{font-size:14px;margin:0 0 4px}#fkp-panel .fkp-sub{font-size:12px;color:#64748b;margin:0 0 8px}#fkp-panel .fkp-list label{display:flex;gap:8px;align-items:center;font-size:14px;margin:3px 0}#fkp-panel .fkp-list small{margin-left:auto;color:#64748b}#fkp-panel .fkp-title{font-size:12px;font-weight:700;color:#475569;margin:10px 0 2px}#fkp-panel button{font-size:13px}#fkp-btn[aria-pressed=true]{background:#c2185b;border-color:#c2185b;color:#fff}';document.head.append(st);}
 const old=$('#fkp-panel');old?.remove();$('#fkp-btn')?.remove();$('#fkp-key')?.remove();
 // кнопка серед керування картою
 const btn=document.createElement('button');btn.type='button';btn.id='fkp-btn';btn.textContent='Запропоновані напрямки';btn.setAttribute('aria-pressed',String(on));
 btn.title='Показати/сховати запропоновані стикування «наш рейс + FlixBus» до міст, яких ще немає в аркуші F+K';
 $('.fk-map-controls').insertBefore(btn,$('#fk-combined')||null);
 btn.onclick=()=>{set(!on);if(on)ctx.openPanel?.();};
 // фільтри в панелі шару
 const cos=[...new Set(C.map(x=>x.country))],cnt=f=>C.filter(f).length;
 const chk=(id,label,n)=>`<label><input type="checkbox" data-fkp="${id}" checked><span>${label}</span>${n!==undefined?'<small>'+n+'</small>':''}</label>`;
 const pn=document.createElement('section');pn.id='fkp-panel';
 pn.innerHTML='<h3>Запропоновані напрямки · <span id="fkp-count"></span></h3><p class="fkp-sub">Нові стикування «наш рейс + FlixBus». Увімкніть кнопкою на карті, а тут оберіть, що показувати.</p>'
  +'<label class="fkp-list" style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="fkp-main"><span><b>Показувати на карті</b></span></label>'
  +'<div id="fkp-body" hidden><div class="fkp-title">Країни</div><div class="fkp-list">'+cos.map(co=>chk('c:'+co,co,cnt(x=>x.country===co))).join('')+'</div>'
  +'<details><summary class="fkp-title" style="cursor:pointer">Окремі міста</summary><div style="display:flex;gap:6px;margin:6px 0"><button type="button" id="fkp-all">Усі</button><button type="button" id="fkp-none">Жодного</button></div><div class="fkp-list" style="max-height:260px;overflow:auto">'
  +cos.map(co=>'<div class="fkp-title">'+co+'</div>'+C.filter(x=>x.country===co).map(x=>chk('m:'+key(x),x.name)).join('')).join('')+'</div></details></div>';
 const anchor=$('#fk-clear-selection');if(anchor)anchor.after(pn);else $('#fk-settings-panel').append(pn);
 pn.querySelector('#fkp-main').checked=on;
 const refresh=()=>{syncUI();drawProposals();fitVisible();};
 pn.querySelector('#fkp-main').onchange=e=>{set(e.target.checked);};
 pn.addEventListener('change',e=>{const id=e.target.dataset?.fkp;if(!id)return;const v=e.target.checked;
  if(id[0]==='p')v?fil.pr.add(+id.slice(1)):fil.pr.delete(+id.slice(1));
  else if(id.startsWith('c:'))v?fil.co.add(id.slice(2)):fil.co.delete(id.slice(2));
  else if(id.startsWith('m:'))v?fil.off.delete(id.slice(2)):fil.off.add(id.slice(2));
  refresh();});
 pn.querySelector('#fkp-all').onclick=()=>{fil.off.clear();refresh();};
 pn.querySelector('#fkp-none').onclick=()=>{C.forEach(x=>fil.off.add(key(x)));refresh();};
 // позначка в легенді
 const legend=$('.fk-legend');if(legend){const k=document.createElement('span');k.id='fkp-key';k.hidden=!on;
  k.innerHTML='<i style="--fk-color:'+COLOR+'"></i>Запропоновані F+K ';legend.append(k);}
 // синхронізація головного чекбокса з кнопкою
 const sync0=syncUI;syncUI=function(){sync0();const m=$('#fkp-main');if(m)m.checked=on;};
 syncUI();drawProposals();
}
