export const fkDirectionLabels={outbound:'Лише з України',inbound:'Лише до України',both:'Туди й назад · див. примітку'};
export function fkLayers(data,{route='all',country='all',alternatives=true}={}){
 const routes=data.routes.filter(r=>(route==='all'||r.id===route)&&(country==='all'||r.country===country));
 const lines=[],nodes=new Map();
 const add=(r,kind,names,path,note,extra={})=>{lines.push({id:r.id+'-'+kind+'-'+lines.length,kind,names,path,note,routeId:r.id,...extra});for(const name of names){const city=data.cities[name];if(!city)throw Error('Unknown F+K place: '+name);if(!nodes.has(name))nodes.set(name,{...city,roles:[],notes:[],hub:false});const c=nodes.get(name);if(!c.roles.includes(kind))c.roles.push(kind);c.hub||=name===r.hub;const info=r.country+' · '+fkDirectionLabels[r.direction]+'. '+(name===r.hub?'Пересадка: '+r.station+'. ':'')+note;if(!c.notes.includes(info))c.notes.push(info);}};
 for(const r of routes){const inbound=r.direction==='inbound',klrNames=inbound?[r.hub,'Україна']:['Україна',r.hub];
  add(r,'klr',klrNames,r.klrPath,r.klrGeometryWarning||'Ділянка KLR за чинним довідником. '+r.note,{provisional:!!r.klrGeometryWarning,direction:r.direction});
  const names=inbound?r.stops.slice(0,r.hubIndex+1):r.stops.slice(r.hubIndex);
  add(r,'flix',names,names.map(n=>[data.cities[n].lon,data.cities[n].lat]),r.note,{direction:r.column==='S'?'outbound':r.direction});
  if(alternatives)for(const a of r.alternatives||[])add(r,'alternative',a.stops,a.stops.map(n=>[data.cities[n].lon,data.cities[n].lat]),a.note,{direction:'outbound'});
 }
 for(const n of nodes.values())n.notes.push(n.coordinateNote);
 return{routes,lines,nodes:[...nodes.values()]};
}
