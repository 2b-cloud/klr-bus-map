import {resolveMapConnection} from './network-connections.js';
import {assessSale} from './sales-policy.js';

export function mapRouteVariants(edge,data,movement,{routes=[]}={}){
 const foreign=[edge.a,edge.b].filter(id=>data.cities[id]?.code!=='UA');
 if(!foreign.length)return [];
 const variants=[];
 for(const route of data.routes){
  if(routes.length&&!routes.includes(route.id))continue;
  if(route.serviceType==='domestic_feeder'||!foreign.every(id=>route.sequences.some(s=>s.includes(id))||(route.directoryFeeders||[]).some(f=>f.ids.includes(id))))continue;
  const plan=resolveMapConnection(edge,data.routes,data.routeExtensions,movement,data.cities,{restrictRoutes:[route.id],preferredRouteId:route.id});
  if(!plan||plan.relationOnly||plan.route!==route.id)continue;
  const from=movement?.from??edge.a,to=movement?.to??edge.b;
  variants.push({routeId:route.id,name:route.name,plan,open:assessSale(edge,data.cities,from,to,{routes:[route.id]}).open});
 }
 return variants;
}
