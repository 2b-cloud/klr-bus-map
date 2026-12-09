import {planInboundReference} from './reference-routing.js';
export {inboundReferenceGap} from './reference-routing.js';
const referenceGraphs=new WeakMap();
function safeSequences(route){return route.sequences.flatMap((ids,sequence)=>{const blocked=new Set((route.geometryQuarantine||[]).filter(q=>q.sequence===sequence).map(q=>q.index)),parts=[];let part=[];ids.forEach((id,i)=>{if(blocked.has(i)){if(part.length)parts.push(part);part=[];}else part.push(id);});if(part.length)parts.push(part);return parts;});}
export function matchingFeederRoutes(route,routes){
 const departure=route.outboundDeparture;
 if(departure?.evidenceType!=='user_confirmation'||departure.allowFeederConnections===false)return [];
 return routes.filter(r=>r.serviceType==='domestic_feeder'&&r.connectionEligibility?.direction==='outbound'&&r.connectionEligibility.evidenceType==='user_confirmation'&&r.connectionEligibility.hubCity===departure.hubCity&&r.connectionEligibility.internationalDepartureTime===departure.time);
}
function confirmedOutbound(routeIds,routes,from,to,cities,preferredRouteId){
 const plans=[];
 for(const routeId of routeIds){const route=routes[routeId];if(!route.outboundDeparture)continue;
  for(const op of route.operationalSequences||[]){if(op.evidenceType!=='user_confirmation'||!op.directional||op.allowGeometry===false)continue;
   const end=op.ids.indexOf(to),start=op.ids.indexOf(from);if(end<0)continue;
   const add=(ids,feeder=null)=>{if(new Set(ids).size!==ids.length)return;const note=op.note+(feeder?' Довіз до '+route.outboundDeparture.hubDepartureLabel+' о '+route.outboundDeparture.time+': '+feeder.name+'. Стикування за вузлом і часом підтверджено; транспортний засіб, місця та пересадка тут не перевіряються.':'');plans.push({ids,route:routeId,approximate:!!feeder||op.geometryType!=='reference_sequence',joined:!!feeder,sections:feeder?[feeder.id,routeId]:[routeId],extension:{name:'Підтверджена логістика',confirmed:true,note,source:op.source}});};
   if(start>=0&&start<end){add(op.ids.slice(start,end+1));continue;}
   const hub=route.outboundDeparture.cityId,hubIndex=op.ids.indexOf(hub);if(hubIndex<0||hubIndex>=end)continue;
   for(const feeder of matchingFeederRoutes(route,routes)){
    const sequences=[...safeSequences(feeder),...(feeder.operationalSequences||[]).filter(s=>s.evidenceType==='user_confirmation').map(s=>s.ids)];
    for(const seq of sequences){const ai=seq.indexOf(from),hi=seq.indexOf(hub);if(ai<0||hi<=ai)continue;add(seq.slice(ai,hi+1).concat(op.ids.slice(hubIndex+1,end+1)),feeder);}
   }
  }
 }
 plans.sort((a,b)=>Number(b.route===preferredRouteId)-Number(a.route===preferredRouteId)||a.ids.length-b.ids.length);
 return plans[0]||null;
}
export function chooseRouteSequence(routeIds,routes,extensions,movement,a,b,cities=[],{preferredRouteId=null,preferredFeederId=null}={}){
 // A declared European feeder joins only its own main route, at the stated
 // transfer city. Do not let a nearby shared stop shorten that feeder.
 const feederFrom=movement?.from??a,feederTo=movement?.to??b;
 const legacyPreference=preferredFeederId&&routes.some(r=>(r.inboundFeeders||[]).some(f=>f.id===preferredFeederId));
 const directoryOptions=legacyPreference?[]:routes.flatMap(r=>r.directoryFeeders||[]).filter(f=>(f.tariffRouteIds||[f.mainRouteId]).some(id=>routeIds.includes(id)));
 directoryOptions.sort((a,b)=>Number(b.id===preferredFeederId)-Number(a.id===preferredFeederId));
 const directoryPlans=[];
 for(const feeder of directoryOptions){const routeId=feeder.mainRouteId;
  if(feederFrom!==feeder.ids.at(-1)&&routes.some(r=>(r.inboundFeeders||[]).some(f=>f.evidenceType==='user_confirmation'&&f.originCityId===feederFrom)))continue;
  if((routes[routeId].confirmedInboundItineraries||[]).some(t=>t.evidenceType==='user_confirmation'&&t.ids.indexOf(feederFrom)>=0&&t.ids.indexOf(feederTo)>t.ids.indexOf(feederFrom)))continue;
  const fi=feeder.ids.indexOf(feederFrom),ti=feeder.ids.indexOf(feederTo);
  const inbound=fi>0&&ti<0,outbound=ti>0&&fi<0;
  if(!inbound&&!outbound)continue;
  if(feeder.direction==='inbound'&&!inbound)continue;
  const hub=feeder.hubCityId;
  const mainFrom=inbound?hub:feederFrom,mainTo=inbound?feederTo:hub;
  const main=chooseRouteSequence([routeId],routes,extensions,{from:mainFrom,to:mainTo},mainFrom,mainTo,cities,{preferredRouteId:routeId,preferredFeederId});
  if(!main)continue;
  const branch=inbound?feeder.ids.slice(0,fi+1).reverse():feeder.ids.slice(0,ti+1);
  let ids=inbound?branch.concat(main.ids.slice(1)):main.ids.concat(branch.slice(1));
  if(new Set(ids).size!==ids.length)continue;
  if(ids[0]!==a)ids.reverse();
  const note=feeder.name+'. Довіз проходить через усі міста своєї ділянки до '+cities[hub].name+', далі — основний маршрут «'+routes[routeId].name+'». Час пересадки та продаж для конкретної пари перевіряються окремо.';
  directoryPlans.push({...main,ids,confirmedItinerary:undefined,joined:true,approximate:true,directoryFeeder:feeder,extension:{name:feeder.name,confirmed:true,note,source:feeder.source}});
 }
 if(directoryPlans.length)return {...directoryPlans[0],directoryFeederVariants:directoryPlans.map(p=>p.directoryFeeder)};
 if(movement&&cities[movement.from]?.code==='UA'&&cities[movement.to]?.code!=='UA'){
  const known=routeIds.filter(id=>routes[id].outboundDeparture),planned=confirmedOutbound(known,routes,movement.from,movement.to,cities,preferredRouteId);
  if(planned||known.length===routeIds.length&&known.length){if(planned&&planned.ids[0]!==a)planned.ids.reverse();return planned;}
 }
 const flow=movement||((cities[a]?.code==='UA')!==(cities[b]?.code==='UA')?{from:cities[a].code==='UA'?b:a,to:cities[a].code==='UA'?a:b}:null);
 if(flow&&cities[flow.from]?.code!=='UA'&&cities[flow.to]?.code==='UA'){
  const planned=planInboundReference(routeIds,routes,extensions,flow.from,flow.to,cities,{preferredRouteId,preferredFeederId});
  if(planned&&planned.ids[0]!==a)planned.ids=[...planned.ids].reverse();
  return planned;
 }
 let best=null;const bases=[];
 for(const route of routeIds){
  const candidates=safeSequences(routes[route]).map(ids=>({ids,approximate:false}));
  for(const extension of (extensions||[]).filter(x=>x.route===route))for(const seq of routes[route].sequences){
   const branch=extension.ids,anchor=branch[0];
   if(seq[seq.length-1]===anchor)candidates.push({ids:[...seq,...branch.slice(1)],approximate:true,extension});
   if(seq[0]===anchor)candidates.push({ids:[...branch].reverse().concat(seq.slice(1)),approximate:true,extension});
  }
  for(const operational of routes[route].operationalSequences||[])if(operational.evidenceType==='user_confirmation'&&operational.allowGeometry!==false)candidates.push({ids:operational.ids.slice(),approximate:true,directional:operational.directional,extension:{name:routes[route].serviceLabel,confirmed:true,note:operational.note,source:operational.source}});
  const feeder=routes[route],hub=feeder.hubConnection;
  if(feeder.serviceType==='domestic_feeder'&&hub?.evidenceType==='user_confirmation')for(const seq of safeSequences(feeder)){
   if(seq[0]===hub.ids.at(-1))candidates.push({ids:hub.ids.concat(seq.slice(1)),approximate:true,extension:{name:feeder.serviceLabel,confirmed:true,note:hub.note}});
   if(seq.at(-1)===hub.ids.at(-1))candidates.push({ids:seq.concat([...hub.ids].reverse().slice(1)),approximate:true,extension:{name:feeder.serviceLabel,confirmed:true,note:hub.note}});
  }
  bases.push(...candidates.map(c=>({...c,route})));
  for(const candidate of candidates){const seq=candidate.ids,ai=seq.indexOf(a),bi=seq.indexOf(b);if(ai<0||bi<0)continue;if(candidate.directional&&(movement?seq.indexOf(movement.from)>=seq.indexOf(movement.to):ai>bi))continue;if((routes[route].geometryQuarantine||[]).some(q=>q.sequence===candidate.sequence&&q.index>=Math.min(ai,bi)&&q.index<=Math.max(ai,bi)))continue;if(movement&&seq.indexOf(movement.from)>=seq.indexOf(movement.to))continue;let ids=seq.slice(Math.min(ai,bi),Math.max(ai,bi)+1);if(ai>bi)ids.reverse();const preferred=route===preferredRouteId,bestPreferred=best?.route===preferredRouteId;if(!best||(preferred&&!bestPreferred)||(preferred===bestPreferred&&(Number(candidate.approximate)<Number(best.approximate)||(candidate.approximate===best.approximate&&ids.length<best.ids.length))))best={...candidate,ids,route};}
 }
 if(best||!cities.length)return best;
 // Join only adjacent places actually listed in reference route sections.
 // Sales availability is deliberately independent of this geographic graph.
 // Ukrainian feeder lists may be recorded in only one direction. Their adjacent
 // stops can connect a schematic path in either order; this does not open sales.
 let graph=referenceGraphs.get(routes);if(!graph){graph=new Map();for(const r of routes)for(const [sequence,seq] of r.sequences.entries())for(let i=1;i<seq.length;i++){if((r.geometryQuarantine||[]).some(q=>q.sequence===sequence&&(q.index===i||q.index===i-1)))continue;const from=seq[i-1],to=seq[i];if(!cities[from]||!cities[to]||from===to)continue;if(!graph.has(from))graph.set(from,[]);const dx=(cities[from].lon-cities[to].lon)*Math.cos((cities[from].lat+cities[to].lat)*Math.PI/360),dy=cities[from].lat-cities[to].lat;graph.get(from).push({to,route:r.id,cost:Math.hypot(dx,dy)+.05});if(cities[from].code==='UA'&&cities[to].code==='UA'){if(!graph.has(to))graph.set(to,[]);graph.get(to).push({to:from,route:r.id,cost:Math.hypot(dx,dy)+.050001});}}for(const extension of extensions||[])for(const seq of [extension.ids,[...extension.ids].reverse()])for(let i=1;i<seq.length;i++){const from=seq[i-1],to=seq[i];if(!cities[from]||!cities[to])continue;if(!graph.has(from))graph.set(from,[]);const dx=(cities[from].lon-cities[to].lon)*Math.cos((cities[from].lat+cities[to].lat)*Math.PI/360),dy=cities[from].lat-cities[to].lat;graph.get(from).push({to,route:extension.route,cost:Math.hypot(dx,dy)+.05});}referenceGraphs.set(routes,graph);}
 function path(from,to,blocked){if(!graph.has(from)||(!graph.has(to)&&![...graph.values()].some(es=>es.some(e=>e.to===to))))return null;const queue=[{id:from,cost:0,ids:[from],routes:[]}],seen=new Map();while(queue.length){queue.sort((a,b)=>a.cost-b.cost);const q=queue.shift();if(seen.has(q.id))continue;seen.set(q.id,q.cost);if(q.id===to)return q;for(const e of graph.get(q.id)||[])if(!seen.has(e.to)&&(!blocked.has(e.to)||e.to===to))queue.push({id:e.to,cost:q.cost+e.cost,ids:[...q.ids,e.to],routes:[...q.routes,e.route]});}return null}
 const from=movement?.from??a,to=movement?.to??b;let score=-1;
 for(const base of bases){const fi=base.ids.indexOf(from),ti=base.ids.indexOf(to);if((fi>=0)===(ti>=0))continue;
  for(let join=0;join<base.ids.length;join++){let primary,bridge,ids;if(fi>=0){if(join<fi)continue;primary=base.ids.slice(fi,join+1);bridge=path(base.ids[join],to,new Set(primary.slice(0,-1)));if(!bridge)continue;ids=[...primary,...bridge.ids.slice(1)];}else{if(join>ti)continue;primary=base.ids.slice(join,ti+1);bridge=path(from,base.ids[join],new Set(primary.slice(1)));if(!bridge)continue;ids=[...bridge.ids,...primary.slice(1)];}
   if(new Set(ids).size!==ids.length)continue;const keep=primary.length;if(keep<score||(keep===score&&best&&ids.length>=best.ids.length))continue;score=keep;const sections=[base.route,...new Set(bridge.routes)],note='Ділянки довідника з’єднано через спільні міста: '+sections.map(id=>routes[id].name).join(' → ')+'. '+(base.extension?.note||'Фактичні пересадки та розклад не перевіряються.');if(ids[0]!==a)ids.reverse();best={ids,route:base.route,approximate:true,joined:true,sections,extension:{name:'Ділянки довідника',note,source:base.extension?.source||'https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit'}};
  }
 }
 if(!best){const bridge=path(from,to,new Set());if(bridge){const sections=[...new Set(bridge.routes)],route=sections[0],ids=bridge.ids.slice();if(ids[0]!==a)ids.reverse();best={ids,route,approximate:true,joined:true,sections,extension:{name:'Ділянки довідника',note:'Схему складено з упорядкованих ділянок довідника: '+sections.map(id=>routes[id].name).join(' → ')+'. Прямий рейс, пересадки та розклад не підтверджуються цією схемою.',source:'https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit'}};}}
 return best;
}
