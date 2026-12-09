import {networkSections} from './network-connections.js';
import {assessSale,domesticEuropean} from './sales-policy.js';

// Country reachability is boarding evidence, not connectivity of the global graph.
const caches=new WeakMap();
function originSections(data){
 let cache=caches.get(data.routes);if(cache?.extensions===data.routeExtensions)return cache.sections;
 const sections=networkSections(data.routes,data.routeExtensions).map(s=>({...s,routeIds:[s.route],journey:s.journey??(s.kind==='schedule'?(s.sequence===0?'outbound':'inbound'):null)}));
 for(const route of data.routes)for(const f of route.inboundFeeders||[]){
  if(f.evidenceType!=='user_confirmation')continue;
  const main=data.routes[f.mainRouteId],tail=main?.sequences?.[1],join=tail?.indexOf(f.ids.at(-1));
  if(join===undefined||join<0)continue;
  const ids=f.ids.concat(tail.slice(join+1));if(new Set(ids).size!==ids.length)continue;
  sections.push({ids,routeIds:[route.id,f.mainRouteId,...(f.tariffRouteIds||[])],journey:'inbound',key:'feeder:'+f.id});
 }
 caches.set(data.routes,{extensions:data.routeExtensions,sections});return sections;
}
export function destinationAssessment(data,edge,originId,{journey='both',routes=[],direction='out'}={}){
 const destinationId=edge.a===originId?edge.b:edge.a,from=direction==='in'?destinationId:originId,to=direction==='in'?originId:destinationId;
 const a=data.cities[from],b=data.cities[to];
 if(!a||!b||![edge.a,edge.b].includes(originId)||from===to||domesticEuropean(a,b))return {status:'unavailable',reason:'domestic'};
 const sale=assessSale(edge,data.cities,from,to,{journey,routes});
 if(sale.open)return {status:'open',reason:'tariff'};
 if(sale.code==='policy_closed'||sale.code==='route_unconfirmed')return {status:'unavailable',reason:sale.code};
 if(a.code==='UA'||b.code==='UA'){
  const inScope=!routes.length||(edge.route||[]).some(id=>routes.includes(id));
  return {status:inScope&&edge.route?.length?'potential':'unavailable',reason:'reference-ukraine'};
 }
 const proof=originSections(data).find(s=>{
  if(routes.length&&!s.routeIds.some(id=>routes.includes(id)))return false;
  if(journey!=='both'&&s.journey&&s.journey!==journey)return false;
  if(journey==='outbound'&&(a.code!=='PL'||!['ES','PT','FR'].includes(b.code)))return false;
  return s.ids.indexOf(from)>=0&&s.ids.indexOf(to)>s.ids.indexOf(from);
 });
 return {status:proof?'potential':'unavailable',reason:proof?'same-route-section':'no-boarding-evidence',section:proof?.key};
}
export function destinationCountryStates(data,originId,edges=data.edges,options={}){
 const countries=new Map();
 for(const edge of edges){if(edge.a!==originId&&edge.b!==originId)continue;const assessment=destinationAssessment(data,edge,originId,options);if(assessment.status==='unavailable')continue;
  const city=data.cities[edge.a===originId?edge.b:edge.a],old=countries.get(city.country);
  if(!old||assessment.status==='open')countries.set(city.country,{status:assessment.status,code:city.code});
 }
 return countries;
}
