export const ukraineOverview={id:'country-UA',name:'Україна',code:'UA',lon:30.5,lat:49,countryOnly:true};
const normal=s=>String(s||'').toLowerCase().replace(/[«»’'\s()—-]/g,'');
export function internationalOverview(network,{context='main',fk=null,logistics=null}={}){
 const lines=[],missing=[],uaNames=new Set(network.cities.filter(c=>c.code==='UA').map(c=>c.name));
 const add=(id,name,stops,{direction='both',group=id,provisional=false,connectUkraine=false}={})=>{
  const points=[];
  for(const city of stops){if(!city||!Number.isFinite(city.lon)||!Number.isFinite(city.lat)){missing.push({route:name,city:city?.name||'Невідома зупинка'});return;}const p=city.code==='UA'||uaNames.has(city.name)?ukraineOverview:{...city,id:city.name+'|'+city.lon+'|'+city.lat};if(points.at(-1)?.id!==p.id)points.push(p);}
  if(!points.some(p=>p.code!=='UA'))return;
  if(connectUkraine&&!points.some(p=>p.countryOnly)){if(direction==='inbound')points.push(ukraineOverview);else points.unshift(ukraineOverview);}
  if(points.length<2)return;
  lines.push({id,name,points,direction,group,provisional});
 };
 const main=()=>{
  for(const r of network.routes){if(!r.sequences.length){if(r.cities.some(i=>network.cities[i].code!=='UA'))missing.push({route:r.name,city:'Немає впорядкованої послідовності'});continue;}
   r.sequences.forEach((seq,i)=>add('klr-'+r.id+'-'+i,r.name+' · '+(i===0?'з України':'до України'),seq.map(id=>network.cities[id]),{direction:i===0?'outbound':'inbound',group:'klr-'+r.id,connectUkraine:true}));
  }
  for(const [i,e] of (network.routeExtensions||[]).entries())add('extension-'+i,e.name,e.ids.map(id=>network.cities[id]),{group:'klr-'+e.route,provisional:!!e.approximate});
 };
 if(context==='logistics'&&logistics){
  for(const r of logistics.routes)add(r.id,r.name,[...logistics.common.stops,...r.cities.slice(1)].map(n=>logistics.cities[n]),{group:r.id,provisional:!!r.provisional});
  for(const f of logistics.feeders){const paths=f.layout==='spokes'?f.cities.map(n=>[f.hub,n]):[[f.hub,...f.cities]];paths.forEach((names,i)=>add(f.id+'-'+i,'Довіз '+f.capacity+' місць · '+names.at(-1),names.map(n=>logistics.cities[n]),{group:f.id,provisional:!!f.provisional}));}
 }else{
  main();
  if(context==='fk'&&fk)for(const r of fk.routes){
   const inbound=r.direction==='inbound',hub=fk.cities[r.hub],service=network.routes.find(n=>normal(r.klrService).includes(normal(n.name))),seq=service?.sequences[inbound?1:0]?.map(id=>network.cities[id])||[];
   let at=seq.findIndex(c=>normal(c.name)===normal(hub?.city||hub?.name));
   if(at<0&&hub){let best=.25;seq.forEach((c,i)=>{const d=Math.hypot((c.lon-hub.lon)*Math.cos(hub.lat*Math.PI/180),c.lat-hub.lat);if(d<best){best=d;at=i;}});}
   const declared=r.stops.map(n=>fk.cities[n]);
   const stops=at<0?declared:inbound?[...declared.slice(0,r.hubIndex),...seq.slice(at)]:[...seq.slice(0,at),...declared.slice(r.hubIndex)];
   add(r.id,'F+K · '+r.name,stops,{group:r.id,direction:r.direction,provisional:at<0||!!r.klrGeometryWarning});
   for(const [i,a] of (r.alternatives||[]).entries())add(r.id+'-alt-'+i,'F+K · '+r.name+' · варіант',a.stops.map(n=>fk.cities[n]),{group:r.id,direction:'outbound',provisional:true});
  }
 }
 const nodes=new Map();for(const line of lines)for(const p of line.points)if(!p.countryOnly)nodes.set(p.id,p);
 return{lines,nodes:[...nodes.values()],missing};
}
