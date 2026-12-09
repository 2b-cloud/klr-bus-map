export function populationValue(city){return city?.populationEvidence&&Number.isFinite(city.population)&&city.population>0?city.population:null;}
export function populationLabel(city){const value=populationValue(city);return value===null?'':value.toLocaleString('uk-UA')+' мешканців';}
export function populationCompact(city){const value=populationValue(city);return value===null?'':value>=1000?(value/1000).toLocaleString('uk-UA',{maximumFractionDigits:1})+' тис.':value.toLocaleString('uk-UA');}
export function sortPopulation(rows,mode='route'){return [...rows].sort(mode==='population'?(a,b)=>(populationValue(b)??-1)-(populationValue(a)??-1)||a.order-b.order:(a,b)=>a.order-b.order);}
