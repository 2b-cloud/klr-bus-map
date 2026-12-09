const edgeIndexes=new WeakMap();
import {assessSale,domesticEuropean} from './sales-policy.js';
const labels={open:'Продаж підтверджено',no_tariff:'Немає підтвердженого тарифу',policy_closed:'Закрито правилом напрямку',route_unconfirmed:'Тариф іншого маршруту',domestic:'Виключено: внутрішній європейський зв’язок'};
export function analyzeRouteSales(data,stopIds,{journey='both',routes=[]}={}){
 let edgeByKey=edgeIndexes.get(data);if(!edgeByKey){edgeByKey=new Map(data.edges.map(e=>[Math.min(e.a,e.b)+'-'+Math.max(e.a,e.b),e]));edgeIndexes.set(data,edgeByKey);}
 const pairs=[];const uniqueStops=[...new Set(stopIds)];
 for(let i=0;i<uniqueStops.length;i++)for(let j=i+1;j<uniqueStops.length;j++){
  const from=uniqueStops[i],to=uniqueStops[j],a=data.cities[from],b=data.cities[to],edge=edgeByKey.get(Math.min(from,to)+'-'+Math.max(from,to));
  const {open,code,positive}=assessSale(edge,data.cities,from,to,{journey,routes});
  const reason=code==='domestic'?'Внутрішні зв’язки в межах однієї європейської країни виключено':code==='open'?'Є ціна та дозволений напрямок продажу':code==='no_tariff'?'У перевірених вкладках немає додатної ціни для цієї пари':code==='route_unconfirmed'?'Ціна є, але не прив’язана до вибраних фільтрами маршрутів':'Для вибраного напрямку рейсу ця пара не відповідає правилам внутрішньоєвропейського продажу';
  const sources=[...new Set(positive.map(t=>'https://docs.google.com/spreadsheets/d/1rd3uvelJo2D2sw7gSLaZxLsq2_nIRh9aqUa9pn7G0yA/edit#gid='+t.gid+'&range='+t.cell))];
  const price=[...new Set(positive.map(t=>t.price+' '+(t.currency==='EUR'?'EUR':t.currency==='UAH'?'UAH':t.currency==='PLN'?'PLN':'валюту не вказано')))].join('; ');
  pairs.push({from,to,fromName:a.name,toName:b.name,fromCountry:a.country,toCountry:b.country,open,code,status:labels[code],reason,price,sources,intermediate:uniqueStops.slice(i+1,j).map(id=>data.cities[id].name).join(' → '),crossBorder:a.code!==b.code,opportunityKind:open?'Продаж відкритий':'Є в маршруті довідника · продаж не відкритий'});
 }
 const opportunities=pairs.filter(p=>!p.open&&!domesticEuropean(data.cities[p.from],data.cities[p.to])),origin=uniqueStops[0];
 const originGaps=opportunities.filter(p=>p.from===origin);
 return {stopIds:uniqueStops,pairs,opportunities,originGaps};
}
