// Аеропорти: зупинки KLR в аеропортах (за назвою станції в розкладі) і українські міста з продажем до них.
const PLANE='M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const AIRPORT_PATTERN=/airport|flughafen|аеропорт|lotnisko|aeroport|aeropuerto|aeroporto|letiště|repülőtér/i;
export function findAirports(stopTimes,cities,normCity){
 const byName=new Map(cities.filter(c=>c.code!=='UA'&&Number.isFinite(c.lat)).map(c=>[normCity(c.name),c])),found=new Map();
 const add=(routeName,stop)=>{if(!stop||!AIRPORT_PATTERN.test(stop[1]||''))return;const city=byName.get(normCity(stop[0]));if(!city)return;
  const a=found.get(city.id)||{id:city.id,name:city.name,country:city.country,stations:new Set(),routes:new Set()};a.stations.add(stop[1]);a.routes.add(routeName);found.set(city.id,a);};
 for(const [name,r] of Object.entries(stopTimes||{})){
  if(name==='__branches')continue;
  [...(r.out||[]),...(r.in||[]),...(r.feeders||[]).flatMap(f=>f.stops||[])].forEach(s=>add(name,s));
 }
 return [...found.values()].sort((a,b)=>a.name.localeCompare(b.name,'uk'));
}
export function drawAirportMarkers(svg,project,scale,model,onSelect){
 if(!svg)return;let layer=svg.querySelector('[data-airport-layer]');
 if(!layer){layer=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');layer.setAttribute('data-airport-layer','');svg.append(layer);}
 if(!model){layer.innerHTML='';return;}
 const ua=model.uaCities.map(c=>{const[x,y]=project(c);return `<g class="airport-ua" role="img" aria-label="${esc(c.name)} · є продаж до аеропортів"><title>${esc(c.name)} · є продаж до/з аеропортів: ${esc(c.airports.join(', '))}</title><circle cx="${x}" cy="${y}" r="${6.5*scale}" fill="none" stroke="#1d6fd8" stroke-width="${2.2*scale}"/></g>`;}).join('');
 const air=model.airports.map(a=>{const c=model.cityById(a.id),[x,y]=project(c),title=a.name+' · аеропорт: '+[...a.stations].join('; ')+' · маршрути: '+[...a.routes].join(', ');
  return `<g class="airport-marker" data-airport="${a.id}" role="button" tabindex="0" aria-label="${esc(a.name)}, аеропорт"><title>${esc(title)}</title><g transform="translate(${x-9*scale},${y-9*scale}) scale(${scale})"><rect x="-1" y="-1" width="20" height="20" rx="5" fill="#1d6fd8" stroke="white" stroke-width="1.5"/><path d="${PLANE}" transform="translate(1.5,1.5) scale(0.62)" fill="white"/></g></g>`;}).join('');
 layer.innerHTML=air; // українські міста з продажем до аеропортів показує основний шар карти (як при виборі України), без синіх кілець
 layer.querySelectorAll('[data-airport]').forEach(g=>{g.onpointerdown=e=>e.stopPropagation();g.onclick=e=>{e.stopPropagation();onSelect&&onSelect(+g.dataset.airport);};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect&&onSelect(+g.dataset.airport);}};});
}
