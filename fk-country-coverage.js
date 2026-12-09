import{fkChoices,fkCountries}from'./fk-journey.js';
export function reachableCountries(data,network,state){
 const overview=!state.uaChosen&&!state.uaId&&!state.country;
 if(overview)return new Set(['Україна',...[...fkChoices(data,network,{direction:'outbound'}),...fkChoices(data,network,{direction:'inbound'})].map(c=>fkCountries[c.city.code])]);
 if(state.direction==='inbound'||!state.uaChosen&&state.country){return new Set(fkChoices(data,network,{uaId:state.uaId,direction:state.direction,country:state.country,target:state.target}).length?['Україна']:[]);}
 return new Set(fkChoices(data,network,{uaId:state.uaId,direction:'outbound'}).map(c=>fkCountries[c.city.code]));
}
