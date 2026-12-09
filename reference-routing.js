// Schematic source sections, not a road router and not a ticket-sales policy.
const caches=new WeakMap();
const source='https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit';
const definitions=[
 ['west',[[20,1,'Львів','Хмельницький',true]]],
 ['odesa',[[20,1,'Львів','Хмельницький',true],[17,0,'Хмельницький','Одеса',false]]],
 ['dnipro',[[20,1,'Львів','Хмельницький',true],[15,0,'Хмельницький','Запоріжжя',false]]],
 ['kremenchuk',[[20,1,'Львів','Хмельницький',true],[16,0,'Хмельницький','Кременчук',false]]],
 ['north',[[18,0,'Львів','Київ',false],[19,0,'Київ','Харків',false]]],
 ['chernivtsi',[[14,0,'Львів','Хмельницький',false]]],
 ['central',[[20,1,'Львів','Хмельницький',true],[21,0,'Хмельницький','Харків',false]]],
 ['svisttal',[[13,1,'Львів','Харків',false]],true],
];

function distance(ids,cities){let n=0;for(let i=1;i<ids.length;i++){const a=cities[ids[i-1]],b=cities[ids[i]],cos=Math.cos((a.lat+b.lat)*Math.PI/360);n+=Math.hypot((a.lon-b.lon)*cos,a.lat-b.lat);}return n;}
function proof(route,sequence,ids,raw,{extension=null}={}){
 const start=raw.indexOf(ids[0]),end=raw.indexOf(ids.at(-1));
 return{route,sequence,start,end,reverse:start>end,ids:ids.slice(),...(extension?{extension:extension.name,source:extension.source,conditional:true}:{})};
}
function joined(sections){const ids=[];for(const s of sections){if(ids.length&&ids.at(-1)!==s.ids[0])return null;ids.push(...s.ids.slice(ids.length?1:0));}return ids;}
function prefix(sections,to){const result=[];for(const s of sections){const p=s.ids.indexOf(to);if(p>=0){if(p)result.push({...s,end:s.reverse?s.start-p:s.start+p,ids:s.ids.slice(0,p+1)});break;}result.push(s);}return result;}
function cleanSection(routes,p){if(p.gatewayConfirmation){const link=routes[p.route]?.inboundGatewayLink;return link?.evidenceType==='user_confirmation'&&p.ids.length===link.ids.length&&p.ids.every((id,i)=>id===link.ids[i]);}const seq=p.extension?null:routes[p.route]?.sequences[p.sequence];if(!seq)return !!p.extension;return !(routes[p.route].geometryQuarantine||[]).some(q=>q.sequence===p.sequence&&q.index>=Math.min(p.start,p.end)&&q.index<=Math.max(p.start,p.end));}

function catalogue(routes,extensions,cities){
 let cache=caches.get(routes);if(cache&&cache.extensions===extensions&&cache.cities===cities)return cache;
 const byName=new Map(cities.map(c=>[c.name,c.id])),corridors=[],inbound=[],connectors=[];
 for(const [key,parts,fallback] of definitions){const sections=[];let valid=true;for(const [route,sequence,from,to,reverse] of parts){const raw=routes[route]?.sequences[sequence],a=byName.get(from),b=byName.get(to),ai=raw?.indexOf(a)??-1,bi=raw?.indexOf(b)??-1;if(ai<0||bi<0||reverse!==(ai>bi)){valid=false;break;}const ids=raw.slice(Math.min(ai,bi),Math.max(ai,bi)+1);if(reverse)ids.reverse();const p=proof(route,sequence,ids,raw);if(!cleanSection(routes,p)){valid=false;break;}sections.push(p);}const ids=valid?joined(sections):null;if(ids&&new Set(ids).size===ids.length)corridors.push({key,sections,ids,fallback:!!fallback,cost:distance(ids,cities)});}
 for(const r of routes)for(let sequence=0;sequence<r.sequences.length;sequence++){
  const raw=r.sequences[sequence];if(!raw.length||cities[raw[0]]?.code==='UA')continue;
  const firstUA=raw.findIndex(id=>cities[id]?.code==='UA');
  // The reference's second schedule block is Europe -> Ukraine. Never borrow
  // the opposite European ordering to manufacture a connection.
  if(firstUA<0&&sequence!==1)continue;
  if(new Set(raw).size!==raw.length)continue;
  const base={route:r.id,sequence,ids:raw,raw,conditional:false};inbound.push(base);
  if(firstUA>=0)connectors.push({...base,ids:raw.slice(0,firstUA+1)});
  for(const extension of extensions||[]){if(extension.route!==r.id||extension.ids[0]!==raw[0])continue;const branch=[...extension.ids].reverse(),ids=branch.concat(raw.slice(1));if(new Set(ids).size===ids.length)inbound.push({...base,ids,extension,conditional:true});}
 }
 cache={extensions,cities,byName,corridors,inbound,connectors,uaPlans:new Map()};caches.set(routes,cache);return cache;
}

function uaPlan(cache,gateway,to,cities){
 const key=gateway+'-'+to;if(cache.uaPlans.has(key))return cache.uaPlans.get(key);
 if(gateway===to)return{ids:[to],sections:[],key:'entry'};
 let plans=cache.corridors.filter(c=>c.ids[0]===gateway&&c.ids.includes(to));if(plans.some(p=>!p.fallback))plans=plans.filter(p=>!p.fallback);
 plans=plans.map(p=>{const sections=prefix(p.sections,to),ids=joined(sections);return{key:p.key,ids,sections,cost:distance(ids,cities)};}).sort((a,b)=>a.cost-b.cost||a.sections.length-b.sections.length);
 const result=plans[0]||null;cache.uaPlans.set(key,result);return result;
}

function primaryProof(base,ids){
 if(!base.extension)return[proof(base.route,base.sequence,ids,base.raw)];
 const anchor=base.extension.ids[0],p=ids.indexOf(anchor);if(p<0)return[proof(base.route,base.sequence,ids,base.extension.ids,{extension:base.extension})];
 const parts=[];if(p>0)parts.push(proof(base.route,base.sequence,ids.slice(0,p+1),base.extension.ids,{extension:base.extension}));if(p<ids.length-1)parts.push(proof(base.route,base.sequence,ids.slice(p),base.raw));return parts;
}

export function planInboundReference(routeIds,routes,extensions,from,to,cities,{preferredRouteId=null,preferredFeederId=null}={}){
 // A complete booking itinerary is stronger evidence than a stitched catalogue
 // path. Reuse only its ordered interval, without inventing an onward journey.
 for(const routeId of routeIds)for(const itinerary of routes[routeId]?.confirmedInboundItineraries||[]){
  if(itinerary.evidenceType!=='user_confirmation')continue;
  const start=itinerary.ids.indexOf(from),end=itinerary.ids.indexOf(to);
  if(start<0||end<=start)continue;
  const ids=itinerary.ids.slice(start,end+1),transfers=itinerary.transfers.filter(t=>ids.indexOf(t.cityId)>0&&ids.indexOf(t.cityId)<ids.length-1),stops=itinerary.stops.slice(start,end+1).map(s=>({...s}));
  const boarding=itinerary.transfers.find(t=>t.cityId===from);if(boarding)stops[0].time=boarding.departure;
  return {ids,route:itinerary.mainRouteId,sections:[routeId],approximate:true,joined:false,returnConnectionStatus:'confirmed_itinerary',confirmedItinerary:{...itinerary,ids,stops,transfers},sectionProofs:[{route:routeId,sequence:null,ids:[...ids],confirmedItinerary:itinerary.id,evidenceType:itinerary.evidenceType}],extension:{name:itinerary.name,confirmed:true,note:itinerary.sourceLabel+'. '+itinerary.geometryNote,source:'./confirmed-itineraries.html#'+itinerary.id}};
 }
 const feederOptions=routes.flatMap(r=>r.inboundFeeders||[]).filter(f=>f.evidenceType==='user_confirmation'&&(f.tariffRouteIds||[f.sourceRouteId]).some(id=>routeIds.includes(id))&&f.ids.indexOf(from)>=0&&f.ids.indexOf(from)<f.ids.length-1&&(f.originCityId===from||f.stops?.some(s=>s.cityId===from)));
 const feederPlans=[];
 for(const originalFeeder of feederOptions){
  const start=originalFeeder.ids.indexOf(from),boarding=originalFeeder.stops?.find(s=>s.cityId===from);
  const feeder=start===0?originalFeeder:{...originalFeeder,originCityId:from,ids:originalFeeder.ids.slice(start),departure:boarding.time,station:boarding.station,stops:originalFeeder.stops.slice(start),boardingAtIntermediate:true};
  const onward=planInboundReference([feeder.mainRouteId],routes,extensions,feeder.ids.at(-1),to,cities);if(!onward)continue;
  const ids=feeder.ids.concat(onward.ids.slice(1));if(new Set(ids).size!==ids.length)continue;
  const transfer=cities[feeder.ids.at(-1)].name;
  const note=feeder.name+': '+cities[feeder.originCityId].name+' '+feeder.departure+' → '+transfer+' '+feeder.arrival+(feeder.arrivalDayOffset?' наступного дня':' того самого дня')+'; пересадка '+feeder.transferMinutes+' хв, відправлення '+feeder.mainDeparture+'. Підтверджено прикладами бронювання: '+feeder.observedDepartureDates.join(', ')+'. Продовження в Україну — за ділянками довідника; подальші стикування потребують окремої перевірки.';
  feederPlans.push({...onward,ids,approximate:true,joined:true,feeder,sections:onward.sections,sectionProofs:[{route:feeder.sourceRouteId,sequence:null,ids:feeder.ids.slice(),feederConfirmation:feeder.id,feederStart:start},...onward.sectionProofs],extension:{name:feeder.name,note,source:routes[feeder.sourceRouteId].inboundReturn.source}});
 }
 if(feederPlans.length){const selected=feederPlans.find(p=>p.feeder.id===preferredFeederId)||feederPlans[0];return {...selected,feederVariants:feederPlans.map(p=>p.feeder)};}
 const cache=catalogue(routes,extensions,cities),bases=cache.inbound.filter(b=>routeIds.includes(b.route)&&b.ids.includes(from)),plans=[];
 for(const base of bases){
  const ai=base.ids.indexOf(from),bi=base.ids.indexOf(to);
  if(bi>ai){const ids=base.ids.slice(ai,bi+1),proofs=primaryProof(base,ids);if(proofs.every(p=>cleanSection(routes,p)))plans.push({ids,proofs,route:base.route,native:true,conditional:base.conditional,cost:distance(ids,cities),sourceGap:null});continue;}
  const firstUA=base.ids.findIndex((id,i)=>i>=ai&&cities[id].code==='UA');
  const entries=[];
  if(firstUA>=0){const ids=base.ids.slice(ai,firstUA+1);entries.push({ids,proofs:primaryProof(base,ids),gateway:ids.at(-1),join:firstUA,tail:[]});}
  else if(routes[base.route].inboundGatewayLink?.evidenceType==='user_confirmation'){
   // Preserve this route's entire return tail. The user's gateway rule fills
   // the missing schematic terminal-to-Lviv link, never a timetable or a detour.
   const link=routes[base.route].inboundGatewayLink,own=base.ids.slice(ai);
   if(own.at(-1)===link.ids[0]){
    const ids=own.concat(link.ids.slice(1)),proofs=primaryProof(base,own);
    proofs.push({route:base.route,sequence:null,start:null,end:null,reverse:false,ids:link.ids.slice(),gatewayConfirmation:true,evidenceType:link.evidenceType,confirmedOn:link.confirmedOn,note:link.note});
    if(new Set(ids).size===ids.length)entries.push({ids,proofs,gateway:ids.at(-1),join:base.ids.length-1,tail:[]});
   }
  }
  else{
   const terminalCountry=cities[base.ids.at(-1)].code;
   for(let join=base.ids.length-1;join>=ai;join--){const anchor=base.ids[join];if(cities[anchor].code!==terminalCountry)continue;
    for(const connector of cache.connectors){const ci=connector.ids.indexOf(anchor);if(ci<0)continue;const own=base.ids.slice(ai,join+1),continuation=connector.ids.slice(ci),ids=own.concat(continuation.slice(1));if(new Set(ids).size!==ids.length)continue;
     const proofs=primaryProof(base,own);if(continuation.length>1)proofs.push(proof(connector.route,connector.sequence,continuation,connector.raw));entries.push({ids,proofs,gateway:ids.at(-1),join,tail:base.ids.slice(join+1)});
    }
    if(entries.length)break; // Latest compatible handoff in the terminal country.
   }
  }
  for(const entry of entries){const ua=uaPlan(cache,entry.gateway,to,cities);if(!ua)continue;const ids=entry.ids.concat(ua.ids.slice(1)),proofs=entry.proofs.concat(ua.sections);if(new Set(ids).size!==ids.length||proofs.some(p=>!cleanSection(routes,p)))continue;plans.push({ids,proofs,route:base.route,native:false,conditional:base.conditional,cost:distance(ids,cities),sourceGap:entry.tail.length?{clippedNativeTail:entry.tail,join:entry.ids[entry.ids.length-(entry.proofs.at(-1)?.ids.length||1)],terminal:base.ids.at(-1)}:null});}
 }
 plans.sort((a,b)=>Number(b.native)-Number(a.native)||Number(b.route===preferredRouteId)-Number(a.route===preferredRouteId)||Number(!!a.sourceGap)-Number(!!b.sourceGap)||Number(a.conditional)-Number(b.conditional)||a.cost-b.cost);
 const p=plans[0];if(!p)return null;
 const sections=[...new Set(p.proofs.map(s=>s.route))],gap=p.sourceGap,extra=gap?' Основна послідовність закінчується у '+cities[gap.terminal].name+'. Її неперервного продовження до України в довіднику немає; показано альтернативне поєднання раніших ділянок без заїзду до '+gap.clippedNativeTail.map(id=>cities[id].name).join(', ')+'.':'';
 const gatewayConfirmed=p.proofs.some(s=>s.gatewayConfirmation);
 const note='Схема складається з ділянок довідника: '+sections.map(id=>routes[id].name).join(' → ')+'.'+(gatewayConfirmed?' Повну зворотну послідовність до останньої закордонної зупинки збережено; продовження до Львова підтверджене користувачем, без уточнених проміжних заїздів і часу прибуття.':'')+extra+(p.conditional?' '+(bases.find(b=>b.route===p.route&&b.extension)?.extension.note||'Ділянка довезення має умовну прив’язку.'):'')+' Це географічна схема. Час стикування, призначення ранкового чи вечірнього довозу та прямий рейс не підтверджуються цією схемою.';
 return{ids:p.ids,route:p.route,approximate:!p.native||p.conditional,joined:!p.native,sections,sectionProofs:p.proofs,sourceGap:gap,gatewayConfirmed,returnConnectionStatus:p.native?'native_sequence':'schematic_only',extension:!p.native||p.conditional?{name:gap?'Альтернативне поєднання ділянок':'Зворотний шлях через Львів',note,source}:null};
}

export function inboundReferenceGap(routeIds,routes,extensions,from,to,cities){
 const cache=catalogue(routes,extensions,cities),bases=cache.inbound.filter(b=>routeIds.includes(b.route)&&b.ids.includes(from));
 if(!bases.length)return'У довіднику немає впорядкованої ділянки від міста «'+cities[from].name+'». Схему для пари «'+cities[from].name+' → '+cities[to].name+'» не домальовано.';
 if(bases.some(b=>routes[b.route].inboundGatewayLink?.evidenceType==='user_confirmation'||b.ids.includes(cache.byName.get('Львів'))))return'Проїзд через Львів підтверджено. Для пари «'+cities[from].name+' → '+cities[to].name+'» бракує відповідної української ділянки або підтвердженої послідовності гілки до міста прибуття. Заїзд через іншу гілку не підставляється.';
 const terminals=[...new Set(bases.map(b=>cities[b.ids.at(-1)].name))];
 return'Кінцеві міста вихідних ділянок: '+terminals.join(', ')+'. Для пари «'+cities[from].name+' → '+cities[to].name+'» бракує відповідного продовження в довіднику. Заїзд через іншу гілку не підставляється.';
}
