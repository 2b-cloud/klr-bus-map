import {analyzeRouteSales} from './sales-opportunities.js';
import {trackPosition} from './route-track.js';

const countries={PT:'Португалія',ES:'Іспанія',FR:'Франція',DE:'Німеччина',PL:'Польща',UA:'Україна',CZ:'Чехія',AT:'Австрія',CH:'Швейцарія',IT:'Італія',HU:'Угорщина',SI:'Словенія',HR:'Хорватія',SK:'Словаччина'};

// Extend only the analysis. GPS candidates never become catalogued sales points.
export function analyzeOpportunityUnion(data,stopIds,gpsRows=[],options={}){
 const catalogue=new Set(stopIds),cities=[...data.cities],nodes=[...new Set(stopIds)].map((id,position)=>({id,position}));
 const extras=new Map(),seen=new Set(),stopCount=nodes.length;
 const path=nodes.map(n=>data.cities[n.id]).filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)).map(c=>[c.lon,c.lat]);
 const gpsPath=options.gpsPath;
 const projected=gpsPath&&gpsRows.length?nodes.map(n=>trackPosition(data.cities[n.id],gpsPath).progress):null;
 const useGPS=projected&&projected.at(-1)>projected[0];
 const start=useGPS?projected[0]:0,end=useGPS?projected.at(-1):stopCount-1;
 if(useGPS)nodes.forEach((n,i)=>{n.position=i===0?start:i===stopCount-1?end:Math.max(start+.0001,Math.min(end-.0001,projected[i]));});
 for(const row of stopCount>1?gpsRows:[]){
  if(row.networkId!==null&&row.networkId!==undefined&&catalogue.has(row.networkId))continue;
  const key=row.geonameId??row.code+'|'+row.name;
  if(seen.has(key))continue;seen.add(key);
  let id=row.networkId;
  if(id===null||id===undefined){id=cities.length;cities.push({...row,id,country:row.country||countries[row.code]||row.code,gpsOnly:true});}
  const progress=useGPS?trackPosition(row,gpsPath).progress:path.length>1?trackPosition(row,path).progress:0;
  if(extras.has(id))continue;
  const position=Math.max(start+.0001,Math.min(end-.0001,progress));
  extras.set(id,row);nodes.push({id,position});
 }
 nodes.sort((a,b)=>a.position-b.position);
 const augmented={...data,cities},analysis=analyzeRouteSales(augmented,nodes.map(n=>n.id),options);
 for(const pair of analysis.pairs){
  pair.fromOrder=analysis.stopIds.indexOf(pair.from)+1;pair.toOrder=analysis.stopIds.indexOf(pair.to)+1;
  pair.fromGPS=extras.get(pair.from)||null;pair.toGPS=extras.get(pair.to)||null;
  pair.opportunityKind=pair.code==='domestic'?'Виключено: внутрішній європейський зв’язок':pair.open?'Продаж відкритий':pair.fromGPS||pair.toGPS?'Не заведено в цьому маршруті · GPS-кандидат':'Є в маршруті довідника · продаж не відкритий';
  if(!pair.open&&(pair.fromGPS||pair.toGPS))pair.reason+=' · GPS-кандидат: перевірити заїзд, зупинку та відкриття тарифу';
 }
 analysis.cities=cities;
 analysis.gpsCities=gpsRows;
 analysis.catalogueIds=[...catalogue];
 analysis.gpsById=extras;
 return analysis;
}
