// Planning data stays separate from catalogue cities, tariffs and GPS opportunities.
export function planningLayers(data,{route='all',feeders=true,pending=false,approach=true}={}){
 const routes=data.routes.filter(r=>route==='all'||r.id===route),ids=new Set(routes.map(r=>r.id));
 const lines=[];
 if(approach&&routes.length){
  for(const branch of data.ukraineBranches||[])lines.push({id:branch.id,kind:'approach',names:branch.stops,path:branch.path,note:branch.note});
  lines.push({id:'approach',kind:'approach',names:data.common.stops,path:data.common.path,note:data.common.note});
 }
 for(const r of routes)lines.push({id:r.id,kind:'main',names:r.cities,path:r.cities.map(n=>[data.cities[n].lon,data.cities[n].lat]),provisional:r.provisional,note:r.note});
 if(feeders)for(const f of data.feeders.filter(f=>f.routeIds.some(id=>ids.has(id)))){
  const branches=f.layout==='spokes'?f.cities.map(n=>[f.hub,n]):[[f.hub,...f.cities]];
  branches.forEach((names,i)=>lines.push({id:f.id+'-'+i,kind:'feeder'+f.capacity,names,path:names.map(n=>[data.cities[n].lon,data.cities[n].lat]),hub:f.hub,note:`Довіз і збір ${f.capacity} місць. Пересадка: ${f.hub}.`}));
 }
 const nodes=new Map();
 for(const l of lines)for(const name of l.names){if(!nodes.has(name))nodes.set(name,{...data.cities[name],roles:[],notes:[]});const n=nodes.get(name);if(!n.roles.includes(l.kind))n.roles.push(l.kind);if(!n.notes.includes(l.note))n.notes.push(l.note);if(l.hub===name)n.hub=true;}
 if(pending)for(const p of data.pending.filter(p=>!p.routeIds.length||p.routeIds.some(id=>ids.has(id))))nodes.set(p.city,{...data.cities[p.city],roles:['pending'],notes:[p.note]});
 return{lines,nodes:[...nodes.values()],routes};
}
