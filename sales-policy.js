export const domesticEuropean=(a,b)=>a?.code===b?.code&&a?.code!=='UA';
// Owner rules, reconciled with all source cells on 16 November 2026.
// Preserve row/column orientation as evidence; journey policy defines sale direction.
export function sourceTariffs(edge,cities){
 const european=cities[edge?.a]?.code!=='UA'&&cities[edge?.b]?.code!=='UA';
 return (edge?.sale||[]).filter(t=>t.price>0&&(!european||t.sheet==='внутрішньоєвропейські'));
}
export function europeanDirections(edge,cities,{journey='both',routes=[]}={}){
 if(!edge)return [];
 const unique=new Map();
 for(const tariff of edge.sale||[]){
  if(tariff.sheet!=='внутрішньоєвропейські'||!(tariff.price>0))continue;
  if(routes.length&&!tariff.routes.some(id=>routes.includes(id)))continue;
  if(journey!=='outbound')for(const [from,to] of [[tariff.from,tariff.to],[tariff.to,tariff.from]])unique.set('inbound:'+from+'-'+to,{from,to,journey:'inbound'});
  if(journey!=='inbound')for(const [from,to] of [[tariff.from,tariff.to],[tariff.to,tariff.from]])if(cities[from]?.code==='PL'&&['ES','PT','FR'].includes(cities[to]?.code))unique.set('outbound:'+from+'-'+to,{from,to,journey:'outbound'});
 }
 return [...unique.values()];
}

// One assessment for the map, catalogue opportunities, GPS and exports.
export function assessSale(edge,cities,from,to,{journey='both',routes=[]}={}){
 const positive=sourceTariffs(edge,cities);
 const tariffs=positive.filter(t=>!routes.length||(t.routes||[]).some(id=>routes.includes(id)));
 const domestic=domesticEuropean(cities[from],cities[to])&&!positive.length;
 const european=cities[from]?.code!=='UA'&&cities[to]?.code!=='UA';
 const open=!domestic&&tariffs.length>0&&(!european||europeanDirections({...edge,a:from,b:to,sale:tariffs},cities,{journey,routes}).some(d=>d.from===from&&d.to===to));
 const code=domestic?'domestic':open?'open':!positive.length?'no_tariff':!tariffs.length?'route_unconfirmed':'policy_closed';
 return {open,code,positive,tariffs};
}
