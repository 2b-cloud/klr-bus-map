// Повна схема пари Україна ↔ Європа за впорядкованими ділянками довідника:
// міжнародний маршрут з тарифу пари з усіма зупинками (вкладка маршруту),
// українська частина з повних послідовностей гілок і підтверджених довозів.
let ctx={stopTimes:null,norm:s=>String(s).toLowerCase()};
export function setDirectoryContext(stopTimes,norm){ctx={stopTimes,norm:norm||ctx.norm};}
// Гілки, якими пасажир не доїжджає до міжнародного рейсу: Херсон, Миколаїв, Запоріжжя сідають на гілки через Хмельницький (рішення користувача 11.12.2026).
const NOT_FEEDERS=new Set(['Херсонська гілка','Чернівці–Київ']);
const isUA=(cities,id)=>cities[id]?.code==='UA';
function idByName(cities){const m=new Map();cities.forEach(c=>{if(c.mergedInto==null&&!m.has(ctx.norm(c.name)))m.set(ctx.norm(c.name),c.id);});return m;}
function namesToIds(stops,byName){const ids=[];for(const s of stops){const id=byName.get(ctx.norm(s[0]));if(id==null)continue;if(!ids.includes(id))ids.push(id);}return ids;}
function domesticSegments(routes,cities,byName){
 const segs=[];
 for(const r of routes){
  const all=r.sequences.flat();if(!all.length||!all.every(id=>isUA(cities,id)))continue;
  r.sequences.forEach((seq,sequence)=>{const bad=new Set((r.geometryQuarantine||[]).filter(q=>q.sequence===sequence).map(q=>q.index));let part=[];seq.forEach((id,i)=>{if(bad.has(i)){if(part.length>1)segs.push({name:r.name,route:r.id,ids:part});part=[];}else part.push(id);});if(part.length>1)segs.push({name:r.name,route:r.id,ids:part});});
  for(const op of r.operationalSequences||[])if(op.evidenceType==='user_confirmation'&&op.allowGeometry!==false&&!op.schematicSegments&&op.ids.length>1&&op.ids.every(id=>isUA(cities,id)))segs.push({name:r.name+' (підтверджена ділянка)',route:r.id,ids:op.ids.slice(),confirmed:true,source:op.source});
 }
 for(const b of ctx.stopTimes?.__branches||[]){if(NOT_FEEDERS.has(b.tab))continue;const ids=namesToIds(b.stops,byName);if(ids.length>1&&ids.every(id=>isUA(cities,id)))segs.push({name:b.tab,route:null,ids});}
 return segs;
}
// Пересадка на міжнародний рейс там, де гілка з’єднується з ним найменшою кількістю пересадок.
// Найменше пересадок, потім найменше зупинок. Якщо кінець ділянки — ціль, їдемо до кінця.
function domesticChain(segs,from,targets,allowReverse=false){
 const list=allowReverse?segs.concat(segs.map(s=>({...s,ids:[...s.ids].reverse(),name:s.name+' (зворотний порядок)',reversed:true}))):segs;
 const best=new Map([[from,{cost:0,ids:[from],legs:[]}]]),queue=[{city:from,cost:0}];
 while(queue.length){queue.sort((a,b)=>a.cost-b.cost);const q=queue.shift(),cur=best.get(q.city);if(!cur||cur.cost<q.cost)continue;
  if(cur.legs.length&&targets.has(q.city))return cur;
  for(const s of list){const i=s.ids.indexOf(q.city);if(i<0)continue;const end=s.ids.length-1;
   const reach=targets.has(s.ids[end])?[end]:Array.from({length:end-i},(_,k)=>i+1+k);
   for(const j of reach){if(j<=i)continue;const ids=cur.ids.concat(s.ids.slice(i+1,j+1));if(new Set(ids).size!==ids.length)continue;const cost=cur.cost+1000+(j-i),to=s.ids[j],old=best.get(to);if(old&&old.cost<=cost)continue;best.set(to,{cost,ids,legs:[...cur.legs,s]});queue.push({city:to,cost});}
  }
 }
 return null;
}
export function directoryItinerary(edge,routes,cities,movement){
 if(!ctx.stopTimes)return null;
 const from=movement?.from,to=movement?.to;if(from==null||to==null)return null;
 const outbound=isUA(cities,from)&&!isUA(cities,to),inbound=!isUA(cities,from)&&isUA(cities,to);if(!outbound&&!inbound)return null;
 const ua=outbound?from:to,eu=outbound?to:from,byName=idByName(cities),lviv=byName.get(ctx.norm('Львів'));
 const routeIds=[...new Set((edge.sale||[]).filter(t=>t.price>0).flatMap(t=>t.routes||[]))];
 let segs=null,best=null;
 for(const rid of routeIds){const r=routes[rid],st=r&&ctx.stopTimes[r.name.trim()];if(!st)continue;
  let seq=namesToIds(outbound?st.out:st.in,byName),ei=seq.indexOf(eu),feeder=null;
  if(ei<0){for(const f of ctx.stopTimes.__euFeeders||[]){if(f.route!==r.name.trim())continue;const fids=namesToIds(f.stops.map(x=>[x]),byName).filter(id=>!seq.includes(id)),fi=fids.indexOf(eu);if(fi<0)continue;
   seq=outbound?seq.concat(fids.slice(0,fi+1)):[...fids.slice(0,fi+1)].reverse().concat(seq);ei=seq.indexOf(eu);feeder=f;break;}}
  if(ei<0)continue;
  const uaStops=seq.map((id,i)=>({id,i})).filter(x=>(outbound?x.i<ei:x.i>ei)&&isUA(cities,x.id));if(!uaStops.length)continue;
  const direct=uaStops.find(x=>x.id===ua);let ids,legs=[];
  if(direct)ids=outbound?seq.slice(direct.i,ei+1):seq.slice(ei,direct.i+1);
  else{segs=segs||domesticSegments(routes,cities,byName);
   if(outbound){let pick=null;for(const h of uaStops){let c=domesticChain(segs,ua,new Set([h.id]));if(!c)c=domesticChain(segs,ua,new Set([h.id]),true);if(c&&(!pick||c.legs.length<pick.c.legs.length||c.legs.length===pick.c.legs.length&&c.ids.length<pick.c.ids.length))pick={c,h};}
    if(!pick)continue;ids=pick.c.ids.concat(seq.slice(pick.h.i+1,ei+1));legs=pick.c.legs;}
   else{let pick=null;for(const h of uaStops){let c=domesticChain(segs,h.id,new Set([ua]));if(!c)c=domesticChain(segs,h.id,new Set([ua]),true);if(c&&(!pick||c.legs.length<pick.c.legs.length||c.legs.length===pick.c.legs.length&&c.ids.length<pick.c.ids.length))pick={c,h};}
    if(!pick)continue;ids=seq.slice(ei,pick.h.i+1).concat(pick.c.ids.slice(1));legs=pick.c.legs;}
  }
  if(new Set(ids).size!==ids.length)continue;
  const cand={ids,route:rid,legs,feeder};if(!best||legs.length<best.legs.length||legs.length===best.legs.length&&ids.length<best.ids.length)best=cand;
 }
 if(!best)return null;
 const ids=best.ids[0]===edge.a?best.ids:[...best.ids].reverse();
 const intl=routes[best.route].name+(best.feeder?' + '+best.feeder.name:'');const parts=outbound?[...best.legs.map(l=>l.name),intl]:[intl,...best.legs.map(l=>l.name)];
 const note='Схему складено з повних послідовностей довідника: '+parts.join(' → ')+'. Показано всі зупинки кожної ділянки. Час пересадок і стикування рейсів перевіряються окремо.';
 return {ids,route:best.route,sections:[...new Set([best.route,...best.legs.map(l=>l.route).filter(x=>x!=null)])],approximate:true,joined:best.legs.length>0,directoryItinerary:true,extension:{name:'Повна схема за довідником',confirmed:true,note,source:best.legs.find(l=>l.source)?.source||'https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit'}};
}
