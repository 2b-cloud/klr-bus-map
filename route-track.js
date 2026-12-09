import {assessSale,domesticEuropean} from './sales-policy.js';

const normalize=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('uk').replace(/[’'`\s._/-]/g,'');
const distance=(a,b)=>Math.hypot((a.lat-b.lat)*111,(a.lon-b.lon)*111*Math.cos(a.lat*Math.PI/180));

export function matchTrackCity(city,network){
 // New imports carry a reviewed name/coordinate match; a nearby suburb is
 // never silently promoted to the catalogue city beside it.
 if(city.directoryMatched)return city.networkId===null?null:network.find(c=>c.id===city.networkId&&c.code===city.code)||null;
 const candidates=network.filter(c=>c.code===city.code);
 const names=[city.name,city.original,city.gpsName,...(city.aliases||[])].map(normalize);
 const exact=candidates.filter(c=>[c.name,...(c.aliases||[])].some(n=>names.includes(normalize(n))));
 if(exact.length===1)return exact[0];
 // Coordinates resolve transcription variants; do not merge neighbouring towns.
 const close=candidates.filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)).map(c=>({city:c,km:distance(city,c)})).sort((a,b)=>a.km-b.km);
 return close[0]?.km<=1.5?close[0].city:null;
}

// Lviv is the boundary of the recorded foreign corridor, not a restriction
// on which Ukrainian city can be assessed for sales potential.
export function trackGeographicCity(city,track,network){
 if(!city||city.code!=='UA'||track.geometryType!=='directory_waypoints')return city;
 if(track.cities.some(c=>matchTrackCity(c,network)?.id===city.id))return city;
 return track.cities.find(c=>c.code==='UA'&&matchTrackCity(c,network)?.name==='Львів')||city;
}
export function selectGPSTrack(tracks,data,{originId=null,destinationId=null,routes=[],preferredRouteId=null,preferredFeederId=null}={}){
 const origin=data.cities.find(c=>c.id===originId),destination=data.cities.find(c=>c.id===destinationId);
 if(!origin||!destination)return null;
 const eligible=[];
 for(const track of tracks){
  if(preferredFeederId&&track.feeder?.id!==preferredFeederId)continue;
  if(routes.length&&!(track.routeIds||[]).some(id=>routes.includes(id)))continue;
  // A named source route cannot be substituted merely because its line passes
  // near the selected cities. Require both cities in the imported sequence.
  const geographicOrigin=trackGeographicCity(origin,track,data.cities),geographicDestination=trackGeographicCity(destination,track,data.cities);
  if(track.geometryType==='directory_waypoints'&&![geographicOrigin,geographicDestination].every(city=>track.cities.some(c=>matchTrackCity(c,data.cities)?.id===(city.networkId??city.id))))continue;
  const start=trackPosition(geographicOrigin,track.path),end=trackPosition(geographicDestination,track.path);
  if(start.km>35||end.km>35||end.progress<=start.progress)continue;
  const preferred=(track.routeIds||[]).includes(preferredRouteId);
  eligible.push({track,score:(preferred?0:100)+(track.geometryType==='directory_waypoints'?-10:0)+start.km+end.km});
 }
 return eligible.sort((a,b)=>a.score-b.score)[0]?.track||null;
}

// Project onto segments (rather than nearby samples) to preserve travel order.
export function trackPosition(city,path){
 let best={km:Infinity,progress:0};
 for(let i=0;i<path.length-1;i++){
  const [x,y]=path[i],[xx,yy]=path[i+1],cos=Math.cos(city.lat*Math.PI/180),dx=(xx-x)*cos,dy=yy-y;
  const t=Math.max(0,Math.min(1,(((city.lon-x)*cos)*dx+(city.lat-y)*dy)/(dx*dx+dy*dy||1)));
  const km=distance(city,{lon:x+t*(xx-x),lat:y+t*(yy-y)});
  if(km<best.km)best={km,progress:i+t};
 }return best;
}
export function trackSalesStatuses(track,data,{originId=null,destinationId=null,routes=null,journey='inbound'}={}){
 const origin=data.cities.find(c=>c.id===originId);
 if(!origin)return [];
 const geographicOrigin=trackGeographicCity(origin,track,data.cities);
 const originMatch=track.cities.find(c=>matchTrackCity(c,data.cities)?.id===originId),start=trackPosition(geographicOrigin,track.path);
 if(!originMatch&&start.km>35)return [];
 const destination=data.cities.find(c=>c.id===destinationId),end=destination?trackPosition(trackGeographicCity(destination,track,data.cities),track.path):null;
 if(end&&(end.km>35||end.progress<=start.progress))return [];
 const route=data.routes.find(r=>r.name===track.from);
 const salesRoutes=routes??track.routeIds??(route?[route.id]:[]);
 const candidates=[...track.cities,...(track.nearbyCities||[])];
 // Keep recorded cities and towns; sales eligibility is assessed separately.
 const rows=candidates.map((city,index)=>({...city,recordedCity:index<track.cities.length,...(track.geometryType==='directory_waypoints'?{km:0,progress:city.pathIndex}:trackPosition(city,track.path)),networkId:matchTrackCity(city,data.cities)?.id??null,status:'potential',sales:[],originName:origin.name})).filter(c=>c.code!=='UA'&&!domesticEuropean(origin,c)&&c.km<=35&&c.progress>start.progress+0.01&&(!end||c.progress<end.progress)&&c.networkId!==originId&&c.networkId!==destinationId);
 for(const row of rows){
  const edge=data.edges.find(e=>(e.a===originId&&e.b===row.networkId)||(e.b===originId&&e.a===row.networkId));
  const sale=assessSale(edge,data.cities,originId,row.networkId,{journey,routes:salesRoutes});
  if(sale.open){row.status='open';row.sales=[{from:origin.name,to:row.name}];}
  row.criterion=(row.networkId===null?'Немає у довіднику мережі · ':'Є у довіднику мережі · ')+(row.status==='open'?'Підтверджена зв’язка на вибраному маршруті':'Кандидат для перевірки відкриття')+' · '+Math.round(row.km)+' км до GPS-треку'+(row.population?' · населення '+row.population.toLocaleString('uk'):'');
 }
 // Preserve every confirmed stop; propose larger catchment centres, not villages.
 const major=rows.filter(c=>c.status==='open'||c.recordedCity||c.population>=5000);
 const clustered=major.filter(c=>c.status==='open'||c.recordedCity||!major.some(other=>other!==c&&other.code===c.code&&other.population>c.population&&distance(c,other)<12));
 return clustered.sort((a,b)=>a.progress-b.progress).map((c,i)=>({...c,order:i+1}));
}

export const trackStatusLabels={open:'Продаж із вибраного міста підтверджено на цьому напрямку',potential:'Потенційна точка · зв’язку з вибраним містом не підтверджено',origin:'Вибране місто відправлення',excluded:'Виключено: внутрішній європейський зв’язок'};
