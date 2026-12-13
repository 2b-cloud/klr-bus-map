import {chooseRouteSequence} from './route-sequences.js';
import {directoryItinerary} from './directory-itinerary.js';

// A map connection is evidence of a geographic path. Prices and bookable
// directions remain owned by sales-policy.js, independent of this index.
const caches=new WeakMap();
export function networkSections(routes,extensions=[]){
 const sections=[];
 const add=(route,ids,kind,sourceKey,extra={})=>{if(ids.length>1)sections.push({route,ids:[...ids],kind,key:route+':'+sourceKey,...extra});};
 for(const r of routes){
  r.sequences.forEach((raw,sequence)=>{let ids=[],start=0;const bad=new Set((r.geometryQuarantine||[]).filter(q=>q.sequence===sequence).map(q=>q.index));
   const flush=()=>{add(r.id,ids,'schedule','sequence:'+sequence+':'+start,{sequence,start});ids=[];};
   raw.forEach((id,i)=>{if(bad.has(i)){flush();start=i+1;}else{if(!ids.length)start=i;if(ids.includes(id)){flush();start=i;}ids.push(id);}});flush();
  });
  (r.operationalSequences||[]).forEach((op,i)=>{if(op.evidenceType==='user_confirmation'&&op.allowGeometry!==false)add(r.id,op.ids,'confirmed','operational:'+i);});
  if(r.inboundGatewayLink?.evidenceType==='user_confirmation')add(r.id,r.inboundGatewayLink.ids,'confirmed','gateway');
  if(r.hubConnection?.evidenceType==='user_confirmation')add(r.id,r.hubConnection.ids,'confirmed','hub');
  for(const t of r.confirmedInboundItineraries||[])if(t.evidenceType==='user_confirmation')add(r.id,t.ids,'confirmed','itinerary:'+t.id,{journey:'inbound'});
  for(const f of r.inboundFeeders||[])if(f.evidenceType==='user_confirmation')add(r.id,f.ids,'confirmed','feeder:'+f.id);
  for(const f of r.directoryFeeders||[])if(f.evidenceType==='directory_transfer')add(r.id,f.direction==='inbound'?[...f.ids].reverse():f.ids,'confirmed','gps-feeder:'+f.id,{oneWay:f.direction==='inbound'});
 }
 for(const [i,e] of extensions.entries())add(e.route,e.ids,'conditional','extension:'+i);
 return sections;
}
function index(routes,extensions,cities){
 let cached=caches.get(routes);if(cached?.extensions===extensions&&cached.cities===cities)return cached;
 const sections=networkSections(routes,extensions),graph=new Map();
 for(const s of sections)for(let i=1;i<s.ids.length;i++)for(const reverse of [false,true]){
  if(reverse&&s.oneWay)continue;
  const a=s.ids[reverse?i:i-1],b=s.ids[reverse?i-1:i],ca=cities[a],cb=cities[b];if(!ca||!cb||a===b)continue;
  const cost=Math.hypot((ca.lon-cb.lon)*Math.cos((ca.lat+cb.lat)*Math.PI/360),ca.lat-cb.lat)+.1+(reverse?.05:0);
  if(!graph.has(a))graph.set(a,[]);graph.get(a).push({to:b,route:s.route,cost,section:s.key,reverse,ids:[a,b]});
 }
 cached={extensions,cities,sections,graph,resolved:new Map()};caches.set(routes,cached);return cached;
}
export function buildNetworkEdges(data){
 const result=data.edges.map(e=>({...e,route:[...e.route],networkDirections:[]})),byPair=new Map(result.map(e=>[e.a+'-'+e.b,e]));
 for(const s of networkSections(data.routes,data.routeExtensions))for(let i=0;i<s.ids.length;i++)for(let j=i+1;j<s.ids.length;j++){
  const a=Math.min(s.ids[i],s.ids[j]),b=Math.max(s.ids[i],s.ids[j]);if(a===b)continue;let e=byPair.get(a+'-'+b);
  if(!e){e={a,b,route:[],matrix:[],adj:[],sale:[],networkDirections:[]};byPair.set(a+'-'+b,e);result.push(e);}
  if(!e.route.includes(s.route))e.route.push(s.route);
  for(const direction of (s.oneWay?[[s.ids[i],s.ids[j]]]:[[s.ids[i],s.ids[j]],[s.ids[j],s.ids[i]]]))if(!e.networkDirections.some(d=>d[0]===direction[0]&&d[1]===direction[1]))e.networkDirections.push(direction);
 }
 // Materialize schematic connections across source sections sharing stops.
 // Cities that occur only in tariffs stay outside this graph.
 const adjacency=new Map(),membership=new Map();
 for(const section of networkSections(data.routes,data.routeExtensions)){for(const id of section.ids){if(!adjacency.has(id))adjacency.set(id,new Set());if(!membership.has(id))membership.set(id,new Set());membership.get(id).add(section.route);}for(let i=1;i<section.ids.length;i++){adjacency.get(section.ids[i-1]).add(section.ids[i]);adjacency.get(section.ids[i]).add(section.ids[i-1]);}}
 const visited=new Set();for(const origin of adjacency.keys()){if(visited.has(origin))continue;const component=[origin];visited.add(origin);for(let i=0;i<component.length;i++)for(const next of adjacency.get(component[i]))if(!visited.has(next)){visited.add(next);component.push(next);}
 for(let i=0;i<component.length;i++)for(let j=i+1;j<component.length;j++){const a=Math.min(component[i],component[j]),b=Math.max(component[i],component[j]);if(byPair.has(a+'-'+b))continue;const edge={a,b,route:[...new Set([...membership.get(a),...membership.get(b)])],matrix:[],adj:[],sale:[],networkOnly:true,networkDirections:[[a,b],[b,a]]};byPair.set(a+'-'+b,edge);result.push(edge);}}
 return result;
}
export function resolveNetworkConnection(routeIds,routes,extensions,movement,a,b,cities,options={}){
 const cache=index(routes,extensions,cities),from=movement?.from??a,to=movement?.to??b;
 const key=[from,to,a,b,routeIds.join(','),(options.restrictRoutes||[]).join(','),options.preferredRouteId,options.preferredFeederId].join('|');
 if(cache.resolved.has(key))return cache.resolved.get(key);
 const keep=p=>{cache.resolved.set(key,p);return p;};
 const inbound=cities[from].code!=='UA'&&cities[to].code==='UA',outbound=cities[from].code==='UA'&&cities[to].code!=='UA';
 const common=cache.sections.filter(s=>s.ids.includes(from)&&s.ids.includes(to));
 const tryRoutes=ids=>{const candidates=outbound?ids.filter(id=>routes[id].outboundDeparture):ids;if(!candidates.length||!inbound&&!outbound&&!common.some(s=>candidates.includes(s.route)))return null;return chooseRouteSequence(candidates,routes,extensions,movement,a,b,cities,options);};
 const valid=p=>p&&p.ids[0]===a&&p.ids.at(-1)===b&&new Set(p.ids).size===p.ids.length;
 const preferred=tryRoutes(routeIds);if(valid(preferred))return keep(preferred);
 const allowed=options.restrictRoutes?.length?options.restrictRoutes:routes.map(r=>r.id);
 if(!options.restrictRoutes?.length){const shared=tryRoutes(allowed);if(valid(shared))return keep(shared);}
 // When only the opposite trip has a complete itinerary, reverse that
 // whole itinerary for the schematic instead of making foreign shortcuts.
 if(inbound||outbound){const oppositeIds=allowed.filter(id=>inbound?routes[id].outboundDeparture:true),opposite=oppositeIds.length?chooseRouteSequence(oppositeIds,routes,extensions,{from:to,to:from},to,from,cities,options):null;
  if(opposite&&opposite.directoryFeeder?.direction!=='inbound'&&opposite.ids[0]===to&&opposite.ids.at(-1)===from&&new Set(opposite.ids).size===opposite.ids.length){const travel=[...opposite.ids].reverse(),ids=travel[0]===a?travel:[...travel].reverse(),sections=[...(opposite.sections?.length?opposite.sections:[opposite.route])].reverse();
   return keep({ids,route:opposite.route,sections,approximate:true,joined:sections.length>1,networkSchematic:true,returnConnectionStatus:'schematic_only',sectionProofs:(opposite.sectionProofs||[]).slice().reverse().map(p=>({...p,ids:[...p.ids].reverse(),reverse:!p.reverse,reversedSource:true})),extension:{name:'Зворотна схема відомого шляху',source:opposite.extension?.source||routes[opposite.route].inboundReturn?.source,note:'Використано зворотний порядок повної відомої послідовності зупинок. Схема зберігає проміжні міста; вона не підтверджує зворотний розклад, час пересадки чи конкретний автобус.'}});
  }
 }
 // Prefer a complete interval in one source over graph stitching. This also
 // allows choosing any intermediate stop and viewing its reverse schematic.
 const direct=[];
 for(const s of cache.sections){if(!allowed.includes(s.route))continue;const i=s.ids.indexOf(from),j=s.ids.indexOf(to);if(i<0||j<0||i===j||s.oneWay&&i>j)continue;
  const ids=s.ids.slice(Math.min(i,j),Math.max(i,j)+1);if(i>j)ids.reverse();direct.push({s,ids,reverse:i>j});
 }
 direct.sort((x,y)=>Number(x.reverse)-Number(y.reverse)||x.ids.length-y.ids.length);
 const found=direct[0];let path;
 if(found)path={ids:found.ids,edges:found.ids.slice(1).map((id,i)=>({route:found.s.route,section:found.s.key,reverse:found.reverse,ids:[found.ids[i],id]}))};
 else{
  const inbound=cities[from].code!=='UA'&&cities[to].code==='UA',outbound=cities[from].code==='UA'&&cities[to].code!=='UA',lviv=cities.find(c=>c.name==='Львів')?.id;
  if(!cache.graph.has(from)||!cache.graph.has(to))return keep(null);
  const queue=[{id:from,ids:[from],edges:[],cost:0,lviv:from===lviv}],seen=new Map(),best=new Map([[from+':'+(from===lviv),0]]);
  while(queue.length){queue.sort((a,b)=>a.cost-b.cost);const q=queue.shift(),state=q.id+':'+q.lviv;if(seen.has(state))continue;seen.set(state,q.cost);
   if(q.id===to){if((inbound||outbound)&&!q.lviv)continue;path=q;break;}
   for(const edge of cache.graph.get(q.id)||[]){if(!allowed.includes(edge.route)||q.ids.includes(edge.to))continue;
    if(inbound&&cities[q.id].code==='UA'&&cities[edge.to].code!=='UA'||outbound&&cities[q.id].code!=='UA'&&cities[edge.to].code==='UA')continue;
    const passedLviv=q.lviv||edge.to===lviv,nextState=edge.to+':'+passedLviv,nextCost=q.cost+edge.cost;if(seen.has(nextState)||(best.get(nextState)??Infinity)<=nextCost)continue;best.set(nextState,nextCost);
    queue.push({id:edge.to,ids:[...q.ids,edge.to],edges:[...q.edges,edge],cost:q.cost+edge.cost,lviv:passedLviv});
   }
  }
 }
 if(!path)return keep(null);
 const sections=[...new Set(path.edges.map(e=>e.route))],ids=path.ids[0]===a?path.ids:[...path.ids].reverse();
 return keep({ids,route:sections[0],sections,approximate:true,joined:sections.length>1,networkSchematic:true,returnConnectionStatus:'schematic_only',sectionProofs:path.edges.map(e=>({route:e.route,ids:e.ids,networkSource:e.section,reverse:e.reverse})),extension:{name:'З’єднання за всією мережею',source:routes[sections[0]].inboundReturn?.source||'https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit',note:'З’єднання побудовано за зупинками маршрутів і підтвердженими ділянками довозів: '+sections.map(id=>routes[id].name).join(' → ')+'. '+(path.edges.some(e=>e.reverse)?'Для частини шляху використано зворотний порядок зупинок. ':'')+'Це схема зв’язку міст; конкретний автобус, час, дні й стикування перевіряються окремо.'}});
}

// A tariff/matrix confirms a relation even when no ordered itinerary was
// supplied. Render that relation separately, never as an invented stop list.
export function resolveMapConnection(edge,routes,extensions,movement,cities,options={}){
 const routeIds=[...new Set([...(edge.previewRouteIds||[]),...(edge.sale||[]).flatMap(t=>t.routes||[]),...(edge.route||[])])].filter(id=>!options.restrictRoutes?.length||options.restrictRoutes.includes(id));
 const from=movement?.from??(cities[edge.a].code==='UA'&&cities[edge.b].code!=='UA'?edge.b:edge.a);
 const to=movement?.to??(from===edge.a?edge.b:edge.a);
 const review=edge.itineraryReview?.find(entry=>entry.from===from&&entry.to===to&&entry.status==='needs_verified_itinerary');
 // The GPS directory now provides an explicit transfer and ordered feeder.
 // It supports a geographic scheme without asserting a verified timetable.
 if(review){const p=chooseRouteSequence(routeIds,routes,extensions,{from,to},edge.a,edge.b,cities,options);if(p?.directoryFeeder)return p;}
 if(!review){
  const path=resolveNetworkConnection(routeIds,routes,extensions,movement,edge.a,edge.b,cities,options);
  // Європейські довози й підтверджені бронюванням маршрути мають пріоритет.
  if(path&&(path.directoryFeeder||path.confirmedItinerary||path.feeder))return path;
  // Україна ↔ Європа: повна схема з усіма зупинками ділянок довідника.
  if(!options.restrictRoutes?.length){const full=directoryItinerary(edge,routes,cities,{from,to});if(full)return full;}
  if(path)return path;
 }
 const tariffs=(edge.sale||[]).filter(t=>t.price>0&&(!options.restrictRoutes?.length||(t.routes||[]).some(id=>options.restrictRoutes.includes(id))));
 const references=[...(edge.matrix||[]),...(edge.route||[])].filter(id=>!options.restrictRoutes?.length||options.restrictRoutes.includes(id));
 if(!tariffs.length&&!references.length)return null;
 const tariff=tariffs[0],route=tariff?.routes?.find(id=>!options.restrictRoutes?.length||options.restrictRoutes.includes(id))??references[0]??null;if(route===null)return null;
 const source=tariff?'https://docs.google.com/spreadsheets/d/1rd3uvelJo2D2sw7gSLaZxLsq2_nIRh9aqUa9pn7G0yA/edit#gid='+tariff.gid+'&range='+tariff.cell:'https://docs.google.com/spreadsheets/d/1i-dp1bp8Hqr_IBw3opCjsp_LGb0fm8q5ny9GO3Esj1A/edit';
 return {ids:[edge.a,edge.b],route,sections:[],approximate:true,joined:false,relationOnly:true,relationEvidence:tariff?'tariff':'matrix',extension:{name:'Зв’язок за тарифом / таблицею',source,note:review?.note??'Зв’язок міст підтверджено '+(tariff?'тарифом':'таблицею сполучень')+'. Пунктир з’єднує міста умовно: він не задає проміжні зупинки, дорожню трасу або прямий автобус.'}};
}
