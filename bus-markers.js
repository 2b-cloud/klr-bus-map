// Anchors, offsets and symbols use map coordinates, so viewBox zoom scales all
// three together without choosing a new collision slot at each zoom level.
export function drawBusMarkers(svg,buses,project,scale,obstacles=[],markerUnits=1){
 let layer=svg.querySelector('[data-bus-layer]');
 if(!layer){layer=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');layer.setAttribute('data-bus-layer','');svg.append(layer);}
 const atPoint=new Map();
 layer.innerHTML=buses.map(bus=>{
  const[x,y]=project(bus.point),key=x+','+y,index=atPoint.get(key)||0;
  atPoint.set(key,index+1);
  const dx=14,dy=12+index*27,color=bus.carrier==='KLR'?'#e10c19':'#65a30d',title='Автобус '+bus.carrier+' · '+bus.name;
  if(bus.carrier==='KLR')return `<g data-bus-carrier="KLR" role="img" aria-label="${title}" transform="translate(${x},${y})"><title>${title}</title><g transform="scale(${markerUnits}) translate(${dx-4},${dy-6+index*18})"><image href="klr-bus-marker.png" x="0" y="0" width="28" height="${(28*0.5833).toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></g></g>`;
  return `<g data-bus-carrier="${bus.carrier}" role="img" aria-label="${title}" transform="translate(${x},${y})"><title>${title}</title><g transform="scale(${markerUnits}) translate(${dx},${dy})"><rect x="0" y="0" width="38" height="18" rx="4" fill="${color}" stroke="white" stroke-width="1.5"/><path d="M4 3H29V8H4ZM31 3H34V12H31Z" fill="white"/><text x="15" y="14" text-anchor="middle" style="font:700 6px Arial,sans-serif;fill:white;stroke:none;paint-order:normal">${bus.carrier}</text><circle cx="8" cy="18" r="3" fill="#193747" stroke="white" stroke-width="1"/><circle cx="29" cy="18" r="3" fill="#193747" stroke="white" stroke-width="1"/></g></g>`;
 }).join('');
}
