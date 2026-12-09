import{assessSale}from'./sales-policy.js';
import{resolveMapConnection}from'./network-connections.js';
export const fkCountries={UA:'Україна',IT:'Італія',DE:'Німеччина',FR:'Франція',GB:'Велика Британія',PT:'Португалія',DK:'Данія',SE:'Швеція',LT:'Литва',LV:'Латвія',EE:'Естонія',BE:'Бельгія',PL:'Польща'};
const policies={B:[11],C:[11],D:[11],E:[11],F:[4],G:[4],H:[1],I:[3,12],J:[24],K:[10],L:[2,13],N:[10],O:[10],P:[4],Q:[4],R:[4]};
const hubNames={'Гамбург':'Гамбурґ','Франкфурт-на-Майні':'Франкфурт'};
const caches=new WeakMap();
function index(network){let c=caches.get(network);if(c)return c;c={edges:new Map(network.edges.map(e=>[[e.a,e.b].sort((a,b)=>a-b).join('-'),e])),plans:new Map()};caches.set(network,c);return c;}
function sequences(route,direction){
 if(direction==='outbound')return route.direction==='inbound'?[]:[route.stops.slice(route.hubIndex)];
 if(route.direction==='outbound')return [];
 if(route.direction==='inbound')return[route.stops.slice(0,route.hubIndex+1)];
 const reverse=(route.alternatives||[]).filter(a=>a.name.startsWith('Зворотна')&&a.stops.at(-1)===route.hub);
 return reverse.length?reverse.map(a=>a.stops):[[...route.stops.slice(route.hubIndex)].reverse()];
}
export function fkChoices(data,network,{uaId=null,direction='outbound',country='',target=''}={}){
 const ua=network.cities.find(c=>c.id===uaId&&c.code==='UA');const out=[];
 for(const route of data.routes){
  const hubName=data.cities[route.hub].city,hub=network.cities.find(c=>c.name===(hubNames[hubName]||hubName));if(!hub)continue;
  const reviewed={H:direction==='outbound'?[1,6]:[],L:direction==='outbound'?[2]:[13],M:direction==='outbound'?[2]:[13],S:[2],T:[5],U:[5],V:[5],W:[5]};
  const allowed=reviewed[route.column]||policies[route.column]||network.routes.filter(r=>r.id<14&&r.cities.includes(hub.id)).map(r=>r.id);
  const edge=ua?index(network).edges.get([ua.id,hub.id].sort((a,b)=>a-b).join('-')):null;
  const sale=ua?assessSale(edge,network.cities,direction==='outbound'?ua.id:hub.id,direction==='outbound'?hub.id:ua.id,{journey:direction,routes:allowed}):null;
  if(ua&&!sale.open)continue;
  for(const seq of sequences(route,direction))for(const name of seq){
   const city=data.cities[name];if(!city||city.code==='UA'||route.column==='M'&&['BE','FR'].includes(city.code))continue;
   if(direction==='inbound'&&route.column==='S'&&['Стокгольм','Норрчепінг','Лінчепінг','Єнчепінг'].some(n=>name.startsWith(n)))continue;
   if(country&&fkCountries[city.code]!==country||target&&name!==target)continue;
   const p=seq.indexOf(name),h=seq.indexOf(route.hub);if(h<0)continue;
   const names=direction==='outbound'?seq.slice(h,p+1):seq.slice(p,h+1);if(!names.length)continue;
   out.push({id:route.id,route,hub,edge,sale,allowed,city,name,flixNames:names,direction});
  }
 }
 return out;
}
export function fkJourneyLayers(data,network,selection){
 const ua=network.cities.find(c=>c.id===selection.uaId&&c.code==='UA');
 const choices=fkChoices(data,network,selection);if(!ua||!selection.target||!choices.length)return{lines:[],nodes:[],routes:[],choices,plan:null};
 const choice=choices.find(c=>c.id===selection.route)||choices[0],r=choice.route,from=selection.direction==='inbound'?choice.hub.id:ua.id,to=selection.direction==='inbound'?ua.id:choice.hub.id;
 const saleRoutes=choice.allowed.filter(id=>choice.sale.tariffs.some(t=>t.routes.includes(id)));const selectedRoute=saleRoutes.includes(selection.klrRouteId)?selection.klrRouteId:saleRoutes[0];const key=[r.id,from,to,selectedRoute].join(':');const cache=index(network);let plan=cache.plans.get(key);
 if(plan===undefined){plan=resolveMapConnection(choice.edge,network.routes,network.routeExtensions,{from,to},network.cities,{restrictRoutes:[selectedRoute],preferredRouteId:selectedRoute});cache.plans.set(key,plan||null);}
 if(!plan)return{lines:[],nodes:[],routes:[r],choices,plan:null,error:'У довіднику немає схеми KLR до цього хаба.'};
 let ids=[...plan.ids];if(ids[0]!==from)ids.reverse();
 const stops=ids.map(id=>network.cities[id]),nodes=new Map(),lines=[];
 const addNode=(c,kind,hub=false,notes=[])=>{if(!nodes.has(c.name))nodes.set(c.name,{...c,roles:[],hub:false,notes:[]});const n=nodes.get(c.name);if(!n.roles.includes(kind))n.roles.push(kind);n.hub||=hub;n.notes.push(...notes);};
 stops.forEach(c=>addNode(c,'klr',c.id===choice.hub.id,['KLR Bus · '+(network.routes[plan.route]?.name||''),c.id===ua.id?'Вибране українське місто':'Проміжне місто чинного маршруту KLR']));
 const transfer=data.cities[r.hub],inbound=selection.direction==='inbound';addNode(transfer,'klr',true,[r.station,r.note]);
 const points=stops.map(c=>[c.lon,c.lat]);if(inbound)points.unshift([transfer.lon,transfer.lat]);else points.push([transfer.lon,transfer.lat]);
 lines.push({id:r.id+'-klr',kind:'klr',path:points,names:stops.map(c=>c.name),direction:selection.direction,provisional:!!plan.relationOnly,note:plan.relationOnly?'Проміжний шлях KLR не заданий. '+(plan.extension?.note||''):'KLR Bus · через усі проміжні міста довідника.'});
 choice.flixNames.forEach(n=>addNode(data.cities[n],'flix',n===r.hub,[r.note]));
 if(choice.flixNames.length>1)lines.push({id:r.id+'-flix',kind:'flix',path:choice.flixNames.map(n=>[data.cities[n].lon,data.cities[n].lat]),names:choice.flixNames,direction:selection.direction,note:r.note});
 return{lines,nodes:[...nodes.values()],routes:[r],choices,plan,choice,klrRouteIds:saleRoutes,selectedKlrRoute:selectedRoute};
}
